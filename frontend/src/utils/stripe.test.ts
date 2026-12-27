import { isStripePaymentIntent, stripeDashboardUrl, toMinorUnits } from './stripe';

describe('stripe utils', () => {
  it('converte reais para centavos sem erro de ponto flutuante', () => {
    expect(toMinorUnits(10.5)).toBe(1050);
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
    expect(toMinorUnits(3899.9)).toBe(389990);
  });

  it('reconhece referência de PaymentIntent', () => {
    expect(isStripePaymentIntent('pi_3Nabc')).toBe(true);
    expect(isStripePaymentIntent('FAKE-123')).toBe(false);
    expect(isStripePaymentIntent(null)).toBe(false);
  });

  it('monta o link do dashboard conforme o modo', () => {
    expect(stripeDashboardUrl('pi_1')).toBe('https://dashboard.stripe.com/test/payments/pi_1');
    expect(stripeDashboardUrl('pi_1', true)).toBe('https://dashboard.stripe.com/payments/pi_1');
  });
});