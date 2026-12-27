using Buynest.Ordering.Api.Domain;
using Buynest.SharedKernel.Exceptions;

namespace Buynest.UnitTests.Ordering;

public class OrderTests
{
    private static Order NewOrder(params (Guid, string, string, decimal, int)[] items) =>
        Order.Create(Guid.NewGuid(), Guid.NewGuid(), "Ana", "Pix", items);

    [Fact]
    public void Total_e_a_soma_dos_subtotais()
    {
        var order = NewOrder((Guid.NewGuid(), "A", "A", 19.99m, 3), (Guid.NewGuid(), "B", "B", 0.03m, 1));

        Assert.Equal(60.00m, order.Total);
        Assert.Matches(@"^PED-\d{6}-[0-9A-F]{6}$", order.Number);
    }

    [Fact]
    public void Pedido_vazio_ou_com_quantidade_invalida_e_recusado()
    {
        Assert.Equal("empty_order", Assert.Throws<BusinessRuleException>(() => NewOrder()).Code);
        Assert.Equal("invalid_quantity", Assert.Throws<BusinessRuleException>(() => NewOrder((Guid.NewGuid(), "A", "A", 1m, 0))).Code);
    }

    [Fact]
    public void Confirmar_e_idempotente_e_pedido_confirmado_nao_cancela()
    {
        var order = NewOrder((Guid.NewGuid(), "A", "A", 1m, 1));
        order.Confirm();
        var updatedAt = order.UpdatedAt;

        order.Confirm();

        Assert.Equal(updatedAt, order.UpdatedAt);
        Assert.Equal("invalid_transition", Assert.Throws<BusinessRuleException>(() => order.Cancel("x")).Code);
        Assert.Equal(OrderStatus.Confirmed, order.Status);
    }

    [Fact]
    public void Cancelar_de_novo_mantem_o_primeiro_motivo()
    {
        var order = NewOrder((Guid.NewGuid(), "A", "A", 1m, 1));

        order.Cancel("Estoque insuficiente");
        order.Cancel("outro");

        Assert.Equal("Estoque insuficiente", order.CancelReason);
    }
}
