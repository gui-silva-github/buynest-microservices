using Buynest.Identity.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buynest.Identity.Api.Persistence
{
    public sealed class IdentityDbContext(DbContextOptions<IdentityDbContext> options) : DbContext(options)
    {
        public DbSet<Tenant> Tenants => Set<Tenant>();
        public DbSet<User> Users => Set<User>();
        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Tenant>(e =>
            {
                e.ToTable("tenants");
                e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            });

            modelBuilder.Entity<User>(e =>
            {
                e.ToTable("users");
                e.Property(x => x.Name).HasMaxLength(150).IsRequired();
                e.Property(x => x.Email).HasMaxLength(200).IsRequired();
                e.Property(x => x.Role).HasMaxLength(30).IsRequired();
                e.HasIndex(x => x.Email).IsUnique();
                e.HasOne<Tenant>().WithMany().HasForeignKey(x => x.TenantId);
            });

            modelBuilder.Entity<RefreshToken>(e =>
            {
                e.ToTable("refresh_tokens");
                e.Property(x => x.Id).ValueGeneratedNever();
                e.Property(x => x.TokenHash).HasMaxLength(64).IsRequired();
                e.HasIndex(x => x.TokenHash).IsUnique();
                e.HasIndex(x => x.FamilyId);
                e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            });
        }
    }
}
