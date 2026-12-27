using Buynest.Contracts;
using Buynest.Inventory.Api.Adapters.Out.Persistence;
using Buynest.Inventory.Api.Application.UseCases;
using Buynest.Inventory.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buynest.IntegrationTests;

[Collection(PostgresCollection.Name)]
public class InventoryDatabaseTests(PostgresFixture postgres)
{
    private static async Task<StockItem> SeedAsync(string database, int quantity)
    {
        var item = StockItem.Create(Guid.NewGuid(), Guid.NewGuid(), "SKU", "Caneca");
        item.RegisterEntry(quantity, null, null);
        await using var db = PostgresFixture.Open<InventoryDbContext>(database, TestTenant.None);
        db.Add(item);
        await db.SaveChangesAsync();
        return item;
    }

    [Fact]
    public async Task Consumer_sem_token_nao_reserva_produto_de_outra_empresa()
    {
        var database = await postgres.NewMigratedDatabaseAsync<InventoryDbContext>();
        var item = await SeedAsync(database, 5);
        await using var db = PostgresFixture.Open<InventoryDbContext>(database, TestTenant.None);
        var service = new StockReservationService(new StockRepository(db));

        Assert.False((await service.ReserveAsync(Guid.NewGuid(), Guid.NewGuid(), [new OrderLine(item.ProductId, 1, 1m)])).Success);
        Assert.True((await service.ReserveAsync(item.TenantId, Guid.NewGuid(), [new OrderLine(item.ProductId, 1, 1m)])).Success);
    }

    [Fact]
    public async Task Ultima_unidade_nao_e_reservada_duas_vezes()
    {
        var database = await postgres.NewMigratedDatabaseAsync<InventoryDbContext>();
        var item = await SeedAsync(database, 1);
        await using var first = PostgresFixture.Open<InventoryDbContext>(database, TestTenant.None);
        await using var second = PostgresFixture.Open<InventoryDbContext>(database, TestTenant.None);
        (await first.StockItems.SingleAsync()).Reserve(Guid.NewGuid(), 1);
        (await second.StockItems.SingleAsync()).Reserve(Guid.NewGuid(), 1);

        await first.SaveChangesAsync();

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => second.SaveChangesAsync());
        Assert.NotEqual(Guid.Empty, item.Id);
    }
}
