using Buynest.Inventory.Api.Domain;
using Buynest.SharedKernel.Exceptions;

namespace Buynest.UnitTests.Inventory;

public class StockItemTests
{
    private static StockItem ItemWith(int quantity)
    {
        var item = StockItem.Create(Guid.NewGuid(), Guid.NewGuid(), "SKU-1", "Caneca");
        item.RegisterEntry(quantity, "Compra", "ana");
        return item;
    }

    [Fact]
    public void Reservar_mais_que_o_disponivel_falha_e_nao_altera_o_saldo()
    {
        var item = ItemWith(5);

        var error = Assert.Throws<BusinessRuleException>(() => item.Reserve(Guid.NewGuid(), 6));

        Assert.Equal("insufficient_stock", error.Code);
        Assert.Equal(5, item.QuantityAvailable);
        Assert.Empty(item.Reservations);
    }

    [Fact]
    public void Confirmar_baixa_o_estoque_e_repetir_nao_muda_nada()
    {
        var item = ItemWith(10);
        var order = Guid.NewGuid();
        item.Reserve(order, 3);
        Assert.Equal((10, 3, 7), (item.QuantityOnHand, item.QuantityReserved, item.QuantityAvailable));

        item.ConfirmReservation(order);
        item.ConfirmReservation(order);

        Assert.Equal((7, 0, 7), (item.QuantityOnHand, item.QuantityReserved, item.QuantityAvailable));
    }

    [Fact]
    public void Liberar_devolve_so_a_reserva_do_pedido()
    {
        var item = ItemWith(10);
        var (order, other) = (Guid.NewGuid(), Guid.NewGuid());
        item.Reserve(order, 3);
        item.Reserve(other, 2);

        item.ReleaseReservation(order);
        item.ReleaseReservation(order);

        Assert.Equal((10, 2, 8), (item.QuantityOnHand, item.QuantityReserved, item.QuantityAvailable));
    }

    [Fact]
    public void Saida_considera_o_disponivel_e_nao_o_saldo_fisico()
    {
        var item = ItemWith(5);
        item.Reserve(Guid.NewGuid(), 4);

        Assert.Equal("insufficient_stock", Assert.Throws<BusinessRuleException>(() => item.RegisterExit(2, null, null)).Code);
        Assert.Equal("adjust_below_reserved", Assert.Throws<BusinessRuleException>(() => item.Adjust(3, null, null)).Code);
    }

    [Fact]
    public void Cada_mudanca_de_saldo_gera_um_movimento_com_o_saldo_final()
    {
        var item = ItemWith(5);
        item.RegisterExit(2, "Avaria", "ana");

        var exit = item.Movements.Last();
        Assert.Equal((MovementType.Exit, -2, 3), (exit.Type, exit.QuantityDelta, exit.BalanceAfter));
    }

    [Fact]
    public void Renomear_ignora_evento_mais_antigo_que_o_ultimo_aplicado()
    {
        var item = ItemWith(1);
        var now = DateTime.UtcNow;

        item.Rename("Caneca azul", now);
        item.Rename("Caneca verde", now.AddSeconds(-1));

        Assert.Equal("Caneca azul", item.ProductName);
    }
}
