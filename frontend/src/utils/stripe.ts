import { loadStripe, type Stripe } from '@stripe/stripe-js';

const stripeInstances = new Map<string, Promise<Stripe | null>>();

/**
 * Carrega o Stripe.js (script oficial de js.stripe.com) UMA vez por chave publicável.
 * É ele que desenha os campos do cartão em iframes do próprio Stripe: o número do cartão
 * nunca passa pelo nosso código nem pelo nosso backend (PCI SAQ A).
 */
export const getStripe = (publishableKey: string) => {
  let instance = stripeInstances.get(publishableKey);
  if (!instance) {
    instance = loadStripe(publishableKey);
    stripeInstances.set(publishableKey, instance);
  }
  return instance;
};

/** O Stripe trabalha com a menor unidade da moeda (centavos): R$ 10,50 → 1050. */
export const toMinorUnits = (amount: number) => Math.round(amount * 100);

/** Link para o pagamento no Dashboard do Stripe. */
export const stripeDashboardUrl = (paymentIntentId: string, liveMode = false) =>
  `https://dashboard.stripe.com/${liveMode ? '' : 'test/'}payments/${paymentIntentId}`;

export const isStripePaymentIntent = (reference: string | null | undefined): reference is string =>
  !!reference && reference.startsWith('pi_');