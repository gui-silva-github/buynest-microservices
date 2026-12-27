using Buynest.Payment.Api.Providers.Stripe;
using Stripe;

namespace Buynest.UnitTests.Payment
{
    public class StripePixInstructionsTests
    {
        private const string TestPage = "https://payments.stripe.com/pix/instructions/test";

        private static PaymentIntent PendingPix(bool livemode) => new()
        {
            Id = "pi_1",
            Status = "requires_action",
            Livemode = livemode,
            NextAction = new PaymentIntentNextAction
            {
                PixDisplayQrCode = new PaymentIntentNextActionPixDisplayQrCode { Data = "000201", HostedInstructionsUrl = TestPage }
            }
        };

        [Theory]
        [InlineData(false, TestPage)]
        [InlineData(true, null)]
        public void Link_que_simula_o_pix_so_sai_em_modo_teste(bool livemode, string? expected)
        {
            var pix = StripePaymentGateway.MapInstructions(PendingPix(livemode))?.Pix;

            Assert.NotNull(pix);
            Assert.Equal("000201", pix.CopyPaste);
            Assert.Equal(expected, pix.TestPaymentUrl);
        }
    }
}
