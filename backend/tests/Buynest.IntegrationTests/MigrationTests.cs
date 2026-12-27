using Buynest.Catalog.Infrastructure.Persistence;
using Buynest.Identity.Api.Persistence;
using Buynest.Inventory.Api.Adapters.Out.Persistence;
using Buynest.Ordering.Api.Infrastructure;
using Buynest.Payment.Api.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Buynest.IntegrationTests;

[Collection(PostgresCollection.Name)]
public class MigrationTests(PostgresFixture postgres)
{
    [Fact] public Task Identity() => NewAndLegacyDatabasesReachTheSameVersion<IdentityDbContext>();
    [Fact] public Task Catalog() => NewAndLegacyDatabasesReachTheSameVersion<CatalogDbContext>();
    [Fact] public Task Inventory() => NewAndLegacyDatabasesReachTheSameVersion<InventoryDbContext>();
    [Fact] public Task Ordering() => NewAndLegacyDatabasesReachTheSameVersion<OrderingDbContext>();
    [Fact] public Task Payment() => NewAndLegacyDatabasesReachTheSameVersion<PaymentDbContext>();

    private async Task NewAndLegacyDatabasesReachTheSameVersion<TDbContext>() where TDbContext : DbContext
    {
        // banco novo, e subir de novo não muda nada
        var fresh = await postgres.NewMigratedDatabaseAsync<TDbContext>();
        await PostgresFixture.MigrateAsync<TDbContext>(fresh);
        await using (var db = PostgresFixture.Open<TDbContext>(fresh, TestTenant.None))
        {
            Assert.Empty(await db.Database.GetPendingMigrationsAsync());
            Assert.False(db.Database.HasPendingModelChanges());
        }

        // banco criado pelo antigo EnsureCreated: as tabelas da primeira migration, sem o histórico
        var legacy = postgres.NewDatabase();
        var options = new DbContextOptionsBuilder<TDbContext>().UseNpgsql(legacy).Options;
        await using (var db = (TDbContext)Activator.CreateInstance(typeof(TDbContext),
            typeof(TDbContext) == typeof(IdentityDbContext) ? [options] : [options, TestTenant.None])!)
        {
            await db.GetService<IMigrator>().MigrateAsync(db.Database.GetMigrations().First());
            await db.Database.ExecuteSqlRawAsync("DROP TABLE \"__EFMigrationsHistory\"");
        }

        await PostgresFixture.MigrateAsync<TDbContext>(legacy);

        await using var migrated = PostgresFixture.Open<TDbContext>(legacy, TestTenant.None);
        Assert.Empty(await migrated.Database.GetPendingMigrationsAsync());
    }
}
