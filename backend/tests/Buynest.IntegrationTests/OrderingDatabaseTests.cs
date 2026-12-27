using Buynest.Contracts;
using Buynest.Ordering.Api.Application;
using Buynest.Ordering.Api.Infrastructure;
using Buynest.Ordering.Api.Saga;
using Buynest.SharedKernel.Exceptions;
using MassTransit;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using NSubstitute;

namespace Buynest.IntegrationTests;

[Collection(PostgresCollection.Name)]
public class OrderingDatabaseTests(PostgresFixture postgres)
{
    private readonly Guid _product = Guid.NewGuid();

    private async Task<Guid> PlaceAsync(string database, TestTenant tenant, string? key, int quantity = 1, string token = "pm_1", Task? gate = null)
    {
        var catalog = Substitute.For<ICatalogClient>();
        catalog.GetProductAsync(_product, Arg.Any<CancellationToken>()).Returns(async _ =>
        {
            if (gate is not null) await gate;
            return (CatalogProduct?)new CatalogProduct(_product, "SKU", "Caneca", 10m, CatalogProductStatus.Active);
        });
        await using var db = PostgresFixture.Open<OrderingDbContext>(database, tenant);
        var service = new OrderService(db, catalog, Substitute.For<IPublishEndpoint>(), tenant, new PlaceOrderRequestValidator());
        return await service.PlaceOrderAsync(new(PaymentMethods.CreditCard, [new(_product, quantity)], token), key);
    }

    private static async Task<int> CountOrdersAsync(string database)
    {
        await using var db = PostgresFixture.Open<OrderingDbContext>(database, TestTenant.None);
        return await db.Orders.CountAsync();
    }

    [Fact]
    public async Task Mesma_chave_devolve_o_mesmo_pedido_mesmo_com_outro_token_de_cartao()
    {
        var database = await postgres.NewMigratedDatabaseAsync<OrderingDbContext>();
        var tenant = TestTenant.New();

        var first = await PlaceAsync(database, tenant, "carrinho-1");
        Assert.Equal(first, await PlaceAsync(database, tenant, "carrinho-1", token: "pm_2"));

        var error = await Assert.ThrowsAsync<ConflictException>(() => PlaceAsync(database, tenant, "carrinho-1", quantity: 2));
        Assert.Equal("idempotency_key_reused", error.Code);

        // a chave é por empresa, e sem chave cada chamada é um pedido
        Assert.NotEqual(first, await PlaceAsync(database, TestTenant.New(), "carrinho-1"));
        Assert.NotEqual(await PlaceAsync(database, tenant, null), await PlaceAsync(database, tenant, null));
        Assert.Equal(4, await CountOrdersAsync(database));
    }

    [Fact]
    public async Task Clique_duplo_simultaneo_cria_um_pedido_so()
    {
        var database = await postgres.NewMigratedDatabaseAsync<OrderingDbContext>();
        var tenant = TestTenant.New();
        // segura todas depois da busca pela chave: nenhuma encontra pedido, e quem decide é o índice único
        var gate = new TaskCompletionSource();
        var calls = Enumerable.Range(0, 5).Select(_ => PlaceAsync(database, tenant, "carrinho-1", gate: gate.Task)).ToList();
        await Task.Delay(1000);
        gate.SetResult();

        var ids = await Task.WhenAll(calls);

        Assert.Single(ids.Distinct());
        Assert.Equal(1, await CountOrdersAsync(database));
    }

    [Fact]
    public async Task Monitor_avisa_so_as_sagas_paradas_na_reserva_alem_do_prazo()
    {
        var database = await postgres.NewMigratedDatabaseAsync<OrderingDbContext>();
        OrderState Saga(string state, int minutes) => new()
        {
            CorrelationId = Guid.NewGuid(), CurrentState = state, PaymentMethod = "Pix", CreatedAt = DateTime.UtcNow.AddMinutes(-minutes)
        };
        var stuck = Saga("ReservingStock", 10);
        await using (var db = PostgresFixture.Open<OrderingDbContext>(database, TestTenant.None))
        {
            db.AddRange(stuck, Saga("ReservingStock", 1), Saga("AwaitingPayment", 10));
            await db.SaveChangesAsync();
        }

        var publish = Substitute.For<IPublishEndpoint>();
        await using var provider = new ServiceCollection()
            .AddScoped(_ => PostgresFixture.Open<OrderingDbContext>(database, TestTenant.None))
            .AddScoped(_ => publish)
            .BuildServiceProvider();
        await new StuckReservationsMonitor(provider.GetRequiredService<IServiceScopeFactory>(),
            Options.Create(new SagaOptions()), NullLogger<StuckReservationsMonitor>.Instance).ExpireOnceAsync(default);

        await publish.Received(1).Publish(Arg.Any<StockReservationExpired>(), Arg.Any<CancellationToken>());
        await publish.Received(1).Publish(new StockReservationExpired(stuck.CorrelationId), Arg.Any<CancellationToken>());
    }
}
