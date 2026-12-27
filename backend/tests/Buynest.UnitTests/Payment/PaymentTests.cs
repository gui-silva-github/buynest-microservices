using Buynest.Contracts;
using Buynest.Payment.Api.Domain;
using Buynest.Payment.Api.Features;
using Buynest.Payment.Api.Providers;
using Buynest.SharedKernel.Exceptions;
using MassTransit;
using NSubstitute;
using PaymentEntity = Buynest.Payment.Api.Domain.Payment;

namespace Buynest.UnitTests.Payment;

public class PaymentTests
{
    private readonly IPublishEndpoint _publish = Substitute.For<IPublishEndpoint>();

    private static PaymentEntity NewPayment() => PaymentEntity.Create(Guid.NewGuid(), Guid.NewGuid(), 10m, "Pix", "Fake");

    [Fact]
    public void Valor_zero_e_recusado() =>
        Assert.Equal("invalid_amount", Assert.Throws<BusinessRuleException>(
            () => PaymentEntity.Create(Guid.NewGuid(), Guid.NewGuid(), 0m, "Pix", "Fake")).Code);

    [Fact]
    public void Pagamento_decidido_nao_muda_mais()
    {
        var payment = NewPayment();
        payment.Approve("ref");

        Assert.Equal("payment_already_processed", Assert.Throws<BusinessRuleException>(() => payment.Reject("x", null)).Code);
        Assert.Equal(PaymentStatus.Approved, payment.Status);
        Assert.False(payment.IsExpired(TimeSpan.Zero, DateTime.UtcNow.AddDays(1)));
    }

    [Fact]
    public async Task Decisao_do_provedor_muda_o_pagamento_e_avisa_a_saga_uma_vez()
    {
        var payment = NewPayment();

        Assert.True(await PaymentOutcome.ApplyAsync(payment, GatewayResult.Approved("ref"), _publish, default));
        // o segundo caminho (webhook x reconciliação) chega tarde
        Assert.False(await PaymentOutcome.ApplyAsync(payment, GatewayResult.Rejected("x"), _publish, default));

        await _publish.Received(1).Publish(Arg.Is<PaymentApproved>(m => m.OrderId == payment.OrderId), Arg.Any<CancellationToken>());
        await _publish.DidNotReceive().Publish(Arg.Any<PaymentRejected>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Resultado_pendente_so_guarda_a_referencia()
    {
        var payment = NewPayment();

        Assert.False(await PaymentOutcome.ApplyAsync(payment, GatewayResult.Pending("ref"), _publish, default));

        Assert.True(payment.IsPending);
        Assert.Equal("ref", payment.ProviderReference);
        Assert.Empty(_publish.ReceivedCalls());
    }
}
