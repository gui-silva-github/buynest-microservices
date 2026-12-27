using Buynest.Contracts;
using Buynest.Inventory.Api.Application.Ports.Out;
using Buynest.Inventory.Api.Application.UseCases;
using Buynest.Inventory.Api.Domain;
using NSubstitute;

namespace Buynest.UnitTests.Inventory;

public class StockReservationServiceTests
{
    private readonly Guid _tenant = Guid.NewGuid();
    private readonly IStockRepository _repository = Substitute.For<IStockRepository>();

    private StockItem Item(int quantity)
    {
        var item = StockItem.Create(_tenant, Guid.NewGuid(), "SKU", "Caneca");
        item.RegisterEntry(quantity, null, null);
        return item;
    }

    private void Has(params StockItem[] items) =>
        _repository.GetByProductIdsAsync(_tenant, Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([.. items]);

    [Fact]
    public async Task Um_item_sem_saldo_impede_a_reserva_de_todos()
    {
        var (ok, missing) = (Item(10), Item(1));
        Has(ok, missing);

        var result = await new StockReservationService(_repository).ReserveAsync(_tenant, Guid.NewGuid(),
            [new OrderLine(ok.ProductId, 2, 1m), new OrderLine(missing.ProductId, 2, 1m)]);

        Assert.False(result.Success);
        Assert.Contains("Caneca", result.Reason);
        Assert.Equal(0, ok.QuantityReserved);
        await _repository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Linhas_repetidas_do_mesmo_produto_sao_somadas()
    {
        var item = Item(5);
        Has(item);

        var result = await new StockReservationService(_repository).ReserveAsync(_tenant, Guid.NewGuid(),
            [new OrderLine(item.ProductId, 2, 1m), new OrderLine(item.ProductId, 3, 1m)]);

        Assert.True(result.Success);
        Assert.Equal(5, item.QuantityReserved);
    }

    [Fact]
    public async Task Produto_de_outra_empresa_nao_e_reservado()
    {
        var item = Item(5);
        Has(item);
        _repository.GetByProductIdsAsync(Arg.Is<Guid>(t => t != _tenant), Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([]);

        var result = await new StockReservationService(_repository).ReserveAsync(Guid.NewGuid(), Guid.NewGuid(),
            [new OrderLine(item.ProductId, 1, 1m)]);

        Assert.False(result.Success);
        Assert.Equal(0, item.QuantityReserved);
    }

    [Fact]
    public async Task Mensagem_repetida_nao_reserva_de_novo()
    {
        var item = Item(5);
        Has(item);
        _repository.OrderHasReservationsAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>()).Returns(true);

        var result = await new StockReservationService(_repository).ReserveAsync(_tenant, Guid.NewGuid(), [new OrderLine(item.ProductId, 1, 1m)]);

        Assert.True(result.Success);
        Assert.Equal(0, item.QuantityReserved);
    }
}
