using Microsoft.EntityFrameworkCore;
using System.Text.Json.Serialization;
using Agenda.Api;
using Agenda.Api.Models;
using Agenda.Api.Dtos;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

// Connection string do PostgreSQL
var cs = "Host=localhost;Port=5432;Database=agenda;Username=postgres;Password=123456";

// Configuração do EF Core + PostgreSQL
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseNpgsql(cs, o => o.MigrationsHistoryTable("__efmigrationshistory"))
       .UseSnakeCaseNamingConvention()
);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles);

builder.Services.AddCors(o =>
    o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

app.UseCors();
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "Agenda API v1");
    c.RoutePrefix = "swagger";
});

app.UseDefaultFiles();
app.UseStaticFiles();

// Migrações automáticas com tratamento de erro
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    try
    {
        db.Database.Migrate();
        app.Logger.LogInformation("✅ Migrações aplicadas com sucesso.");
    }
    catch (Exception ex)
    {
        app.Logger.LogError(ex, "❌ Erro ao aplicar migrações do EF Core.");
    }
}


// Obter contatos (com filtros)
app.MapGet("/api/contatos", async (AppDbContext db, string? nome, string? numero) =>
{
    var query = db.Contatos.Include(c => c.Telefones).AsQueryable();

    if (!string.IsNullOrWhiteSpace(nome))
        query = query.Where(c => EF.Functions.ILike(c.Nome, $"%{nome}%"));

    if (!string.IsNullOrWhiteSpace(numero))
        query = query.Where(c => c.Telefones.Any(t => EF.Functions.ILike(t.Numero, $"%{numero}%")));

    return await query.OrderBy(c => c.Nome).ToListAsync();
});

// Obter contato por ID
app.MapGet("/api/contatos/{id:long}", async (AppDbContext db, long id) =>
{
    var contato = await db.Contatos.Include(c => c.Telefones).FirstOrDefaultAsync(c => c.Id == id);
    return contato is null ? Results.NotFound() : Results.Ok(contato);
});

// Criar novo contato
app.MapPost("/api/contatos", async (AppDbContext db, ContatoDto dto) =>
{
    var c = new Contato { Nome = dto.Nome, Idade = dto.Idade };
    c.Telefones = (dto.Telefones ?? new()).Select(n => new Telefone { Numero = n }).ToList();
    db.Contatos.Add(c);
    await db.SaveChangesAsync();
    return Results.Created($"/api/contatos/{c.Id}", c);
});

// Atualizar contato existente
app.MapPut("/api/contatos/{id:long}", async (AppDbContext db, long id, ContatoDto dto) =>
{
    var c = await db.Contatos.Include(x => x.Telefones).FirstOrDefaultAsync(x => x.Id == id);
    if (c is null) return Results.NotFound();

    c.Nome = dto.Nome;
    c.Idade = dto.Idade;
    db.Telefones.RemoveRange(c.Telefones);
    c.Telefones = (dto.Telefones ?? new()).Select(n => new Telefone { Numero = n, ContatoId = c.Id }).ToList();

    await db.SaveChangesAsync();
    return Results.Ok(c);
});

// Excluir contato + gerar log
app.MapDelete("/api/contatos/{id:long}", async (AppDbContext db, long id) =>
{
    var c = await db.Contatos.Include(x => x.Telefones).FirstOrDefaultAsync(x => x.Id == id);
    if (c is null) return Results.NotFound();

    db.Remove(c);
    await db.SaveChangesAsync();

    // Grava log em arquivo texto
    var logsDir = Path.Combine(AppContext.BaseDirectory, "Logs");
    Directory.CreateDirectory(logsDir);
    var path = Path.Combine(logsDir, "exclusoes.txt");
    await File.AppendAllLinesAsync(path, new[]
    {
        $"{DateTime.Now:yyyy-MM-dd HH:mm:ss}; ContatoId={c.Id}; Nome=\"{c.Nome}\""
    });

    return Results.NoContent();
});

app.Run();
