using Buynest.Contracts;
using Buynest.Ordering.Api.Saga;
using MassTransit;
using MassTransit.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace Buynest.UnitTests.Ordering;

/// <summary>A saga no ambiente de teste do MassTransit: transporte e repositório em memória, sem RabbitMQ.</summary>
public sealed class OrderStateMachineTests : IAsyncLifetime
{
    private readonly Guid _order = Guid.NewGuid();
    private readonly Guid _tenant = Guid.NewGuid();
    private ServiceProvider _provider = null!;
    private ITestHarness _harness = null!;
    private ISagaStateMachineTestHarness<OrderStateMachine, OrderState> _saga = null!;

    public async Task InitializeAsync()
    {
        _provider = new ServiceCollection()
            .AddMassTransitTestHarness(x =>
            {
                x.SetTestTimeouts(TimeSpan.FromSeconds(10), TimeSpan.FromMilliseconds(500));
                x.AddSagaStateMachine<OrderStateMachine, OrderState>().InMemoryRepository();
            })
            .BuildServiceProvider(true);
        _harness = _provider.GetRequiredService<ITestHarness>();
        await _harness.Start();
        _saga = _harness.GetSagaStateMachineHarness<OrderStateMachine, OrderState>();
    }

    public async Task DisposeAsync() => await _provider.DisposeAsync();

    private async Task SubmitAsync()
    {
        await _harness.Bus.Publish(new OrderSubmitted(_order, _tenant, Guid.NewGuid(), 50m, PaymentMethods.CreditCard,
            [new OrderLine(Guid.NewGuid(), 1, 50m)], "pm_card_visa"));
        await InStateAsync(m => m.ReservingStock);
    }

    private async Task ReachPaymentAsync()
    {
        await SubmitAsync();
        await _harness.Bus.Publish(new StockReserved(_order));
        await InStateAsync(m => m.AwaitingPayment);
    }

    private async Task InStateAsync(Func<OrderStateMachine, State> state) =>
        Assert.NotNull(await _saga.Exists(_order, state));

    private Task<bool> PublishedAsync<T>() where T : class => _harness.Published.Any<T>();
    private int PublishedNow<T>() where T : class => _harness.Published.Select<T>().Count();

    /// <summary>Publica e espera a saga consumir; falha se ela tratar a mensagem como erro.</summary>
    private async Task SendAsync<T>(T message, int expectedCount = 1) where T : class
    {
        await _harness.Bus.Publish(message);
        for (var i = 0; i < 100 && _saga.Consumed.Select<T>().Count() < expectedCount; i++) await Task.Delay(50);
        Assert.Equal(expectedCount, _saga.Consumed.Select<T>().Count());
        Assert.DoesNotContain(_saga.Consumed.Select<T>(), m => m.Exception is not null);
    }

    [Fact]
    public async Task Pagamento_aprovado_confirma_estoque_e_pedido()
    {
        await ReachPaymentAsync();
        var request = _harness.Published.Select<RequestPayment>().Single().Context.Message;
        Assert.Equal((_tenant, 50m, "pm_card_visa"), (request.TenantId, request.Amount, request.PaymentToken));

        await SendAsync(new PaymentApproved(_order, Guid.NewGuid()));

        await InStateAsync(m => m.Completed);
        Assert.True(await PublishedAsync<ConfirmStock>());
        Assert.True(await PublishedAsync<OrderConfirmed>());
        Assert.Equal(0, PublishedNow<ReleaseStock>());
    }

    [Fact]
    public async Task Pagamento_recusado_devolve_o_estoque_e_cancela()
    {
        await ReachPaymentAsync();

        await SendAsync(new PaymentRejected(_order, Guid.NewGuid(), "Saldo insuficiente."));

        await InStateAsync(m => m.Cancelled);
        Assert.True(await PublishedAsync<ReleaseStock>());
        Assert.True(await PublishedAsync<OrderCancelled>());
        Assert.Equal(0, PublishedNow<ConfirmStock>());
    }

    [Fact]
    public async Task Falta_de_estoque_cancela_sem_cobrar()
    {
        await SubmitAsync();

        await SendAsync(new StockReservationFailed(_order, "Estoque insuficiente"));

        await InStateAsync(m => m.Cancelled);
        Assert.Equal("Estoque insuficiente", _harness.Published.Select<OrderCancelled>().Single().Context.Message.Reason);
        Assert.Equal(0, PublishedNow<RequestPayment>());
    }

    [Fact]
    public async Task Estoque_sem_resposta_no_prazo_cancela_e_a_reserva_atrasada_e_devolvida()
    {
        await SubmitAsync();

        await SendAsync(new StockReservationExpired(_order));
        await InStateAsync(m => m.Cancelled);
        Assert.Equal(OrderStateMachine.StockTimeoutReason, _harness.Published.Select<OrderCancelled>().Single().Context.Message.Reason);
        Assert.Equal(0, PublishedNow<ReleaseStock>());

        await SendAsync(new StockReserved(_order));
        Assert.True(await PublishedAsync<ReleaseStock>());
        Assert.Equal(0, PublishedNow<RequestPayment>());
    }

    [Fact]
    public async Task Mensagens_repetidas_ou_atrasadas_nao_cobram_de_novo()
    {
        await ReachPaymentAsync();

        await SendAsync(new StockReserved(_order), expectedCount: 2);
        await SendAsync(new StockReservationExpired(_order));

        await InStateAsync(m => m.AwaitingPayment);
        Assert.Equal(1, PublishedNow<RequestPayment>());
        Assert.Equal(0, PublishedNow<OrderCancelled>());
    }

    [Fact]
    public async Task Pedido_concluido_ignora_tudo_que_chegar_depois()
    {
        await ReachPaymentAsync();
        await SendAsync(new PaymentApproved(_order, Guid.NewGuid()));
        await InStateAsync(m => m.Completed);

        await SendAsync(new PaymentRejected(_order, Guid.NewGuid(), "x"));
        await SendAsync(new StockReservationExpired(_order));
        await SendAsync(new StockReserved(_order), expectedCount: 2);

        await InStateAsync(m => m.Completed);
        Assert.Equal(0, PublishedNow<ReleaseStock>());
        Assert.Equal(0, PublishedNow<OrderCancelled>());
    }
}
