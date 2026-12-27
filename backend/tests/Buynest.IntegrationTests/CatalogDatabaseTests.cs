using Buynest.Catalog.Domain.Products;
using Buynest.Catalog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Buynest.IntegrationTests;

[Collection(PostgresCollection.Name)]
public class CatalogDatabaseTests(PostgresFixture postgres)
{
    private static Product NewProduct(Guid tenant, string sku = "SKU-1") =>
        Product.Create(tenant, sku, "Caneca", null, 10m, ProductCategory.Home, false, "ana");

    [Fact]
    public async Task Rls_isola_as_empresas_mesmo_em_sql_escrito_a_mao()
    {
        var database = await postgres.NewMigratedDatabaseAsync<CatalogDbContext>();
        var (a, b) = (TestTenant.New(), TestTenant.New());
        foreach (var tenant in new[] { a, b })
        {
            await using var db = PostgresFixture.Open<CatalogDbContext>(database, tenant);
            db.Add(NewProduct(tenant.TenantId)); // mesmo SKU nas duas: permitido
            await db.SaveChangesAsync();
        }

        await using var asA = PostgresFixture.Open<CatalogDbContext>(database, a);
        Assert.Equal([a.TenantId], await asA.Database.SqlQueryRaw<Guid>("SELECT \"TenantId\" AS \"Value\" FROM products").ToListAsync());
        // tabela filha, sem TenantId: protegida através do pai
        Assert.Equal(1, await asA.Database.SqlQueryRaw<int>("SELECT count(*)::int AS \"Value\" FROM product_status_history").SingleAsync());
        Assert.Equal(1, await asA.Database.ExecuteSqlRawAsync("DELETE FROM products"));

        // consumer (sem tenant) enxerga todas
        await using var consumer = PostgresFixture.Open<CatalogDbContext>(database, TestTenant.None);
        Assert.Equal([b.TenantId], await consumer.Products.Select(p => p.TenantId).ToListAsync());
    }

    [Fact]
    public async Task Rls_recusa_gravar_para_outra_empresa_e_falha_fechada_sem_tenant_definido()
    {
        var database = await postgres.NewMigratedDatabaseAsync<CatalogDbContext>();
        var tenant = TestTenant.New();
        await using (var db = PostgresFixture.Open<CatalogDbContext>(database, tenant))
        {
            db.Add(NewProduct(tenant.TenantId));
            await db.SaveChangesAsync();
            db.Add(NewProduct(Guid.NewGuid()));
            var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());
            Assert.Equal(PostgresErrorCodes.InsufficientPrivilege, Assert.IsType<PostgresException>(error.InnerException).SqlState);
        }

        await using var connection = new NpgsqlConnection(database);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand("SET ROLE buynest_app; SELECT count(*) FROM products", connection);
        Assert.Equal(0L, await command.ExecuteScalarAsync());
    }

    [Fact]
    public async Task Duas_edicoes_simultaneas_a_segunda_recebe_conflito()
    {
        var database = await postgres.NewMigratedDatabaseAsync<CatalogDbContext>();
        var tenant = TestTenant.New();
        var product = NewProduct(tenant.TenantId);
        await using var first = PostgresFixture.Open<CatalogDbContext>(database, tenant);
        first.Add(product);
        await first.SaveChangesAsync();

        await using var second = PostgresFixture.Open<CatalogDbContext>(database, tenant);
        var stale = await second.Products.SingleAsync();
        Assert.NotEqual(0u, stale.Version);

        product.Update("Primeira", null, 11m, ProductCategory.Home, false);
        await first.SaveChangesAsync();
        stale.Update("Segunda", null, 12m, ProductCategory.Home, false);

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => second.SaveChangesAsync());
    }

    [Fact]
    public async Task Sku_repetido_na_mesma_empresa_e_barrado_pelo_indice_que_o_middleware_conhece()
    {
        var database = await postgres.NewMigratedDatabaseAsync<CatalogDbContext>();
        var tenant = TestTenant.New();
        await using var db = PostgresFixture.Open<CatalogDbContext>(database, tenant);
        db.AddRange(NewProduct(tenant.TenantId), NewProduct(tenant.TenantId));

        var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());

        var pg = Assert.IsType<PostgresException>(error.InnerException);
        Assert.Equal((PostgresErrorCodes.UniqueViolation, "IX_products_TenantId_Sku"), (pg.SqlState, pg.ConstraintName));
    }
}
