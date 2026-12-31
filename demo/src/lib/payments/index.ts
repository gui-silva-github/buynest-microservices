import 'server-only';
import type { PaymentProvider } from '@/features/payments/types';
import { env } from '@/lib/env';
import { fakeGateway } from './fake';
import type { PaymentGateway } from './gateway';
import { createStripeClient, createStripeGateway } from './stripe';

/** Pelo provedor gravado no pagamento: trocar PAYMENT_PROVIDER não abandona os pendentes do anterior. */
export function gatewayFor(provider: PaymentProvider): PaymentGateway {
  if (provider === 'Fake') return fakeGateway;
  const { STRIPE_SECRET_KEY } = env();
  if (!STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY não configurada.');
  return createStripeGateway(createStripeClient(STRIPE_SECRET_KEY));
}
