using Microsoft.EntityFrameworkCore;
using Agenda.Api.Models;

namespace Agenda.Api
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Contato> Contatos => Set<Contato>();
        public DbSet<Telefone> Telefones => Set<Telefone>();

        protected override void OnModelCreating(ModelBuilder mb)
        {
            mb.Entity<Contato>(e =>
            {
                e.ToTable("contato"); // minúsculo
                e.HasKey(c => c.Id);
                e.Property(c => c.Nome).HasMaxLength(100).IsRequired();
                e.Property(c => c.Idade);
                e.HasMany(c => c.Telefones)
                 .WithOne(t => t.Contato!)
                 .HasForeignKey(t => t.ContatoId)
                 .OnDelete(DeleteBehavior.Cascade);
            });

            mb.Entity<Telefone>(e =>
            {
                e.ToTable("telefone"); // minúsculo
                e.HasKey(t => t.Id);
                e.Property(t => t.Numero).HasMaxLength(16).IsRequired();
                e.HasIndex(t => t.Numero);
            });
        }
    }
}
