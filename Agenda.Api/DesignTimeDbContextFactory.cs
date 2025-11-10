using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Agenda.Api;

public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var cs = "Host=localhost;Port=5432;Database=agenda;Username=postgres;Password=123456";
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(cs, o => o.MigrationsHistoryTable("__efmigrationshistory")) // <-- alinhar com Program.cs
            .UseSnakeCaseNamingConvention()
            .Options;

        return new AppDbContext(options);
    }
}
