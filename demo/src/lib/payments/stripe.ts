import 'server-only';
import Stripe from 'stripe';
import { EXPIRED, PROVIDER_UNAVAILABLE, translateDecline } from './decline-reasons';
import {
  PENDING_TIMEOUT_MS,
  ProviderUnavailableError,
  type ChargeRequest,
  type GatewayResult,
  type PaymentGateway,
} from './gateway';

const REQUEST_TIMEOUT_MS = 8_000;
const RECENT_INTENTS = 100;

/** O Stripe trabalha na menor unidade da moeda: R$ 10,50 → 1050. */
const toCents = (amount: number) => Math.round(amount * 100);

/** https://docs.stripe.com/payments/paymentintents/lifecycle */
export function mapIntent(intent: Stripe.PaymentIntent, cancelReason = EXPIRED): GatewayResult {
  const reference = intent.id;
  switch (intent.status) {
    case 'succeeded':
      return { status: 'Approved', reference };
    case 'canceled':
      return { status: 'Rejected', reference, reason: cancelReason };
    case 'requires_payment_method': {
      const failure = intent.last_payment_error;
      return { status: 'Rejected', reference, reason: translateDecline(failure?.decline_code ?? failure?.code) };
    }
    default:
      return { status: 'Pending', reference };
  }
}

const isTransient = (error: unknown) =>
  error instanceof Stripe.errors.StripeConnectionError ||
  error instanceof Stripe.errors.StripeAPIError ||
  error instanceof Stripe.errors.StripeRateLimitError ||
  (error instanceof Stripe.errors.StripeError && (error.statusCode ?? 0) >= 500);

async function guard<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    throw isTransient(error) ? new ProviderUnavailableError(error) : error;
  }
}

function chargeParams({ orderId, tenantId, amount, method, token }: ChargeRequest): Stripe.PaymentIntentCreateParams {
  const common = {
    amount: toCents(amount),
    currency: 'brl',
    confirm: true,
    description: `BuyNest - pedido ${orderId}`,
    // só dados não sensíveis, e nada que mude entre tentativas: a chave de idempotência exige os mesmos parâmetros
    metadata: { order_id: orderId, tenant_id: tenantId },
  };
  // um único método e sem redirecionamento: não precisa de return_url
  return method === 'Pix'
    ? {
        ...common,
        allowed_payment_method_types: ['pix'],
        payment_method_data: { type: 'pix' },
        payment_method_options: { pix: { expires_after_seconds: PENDING_TIMEOUT_MS / 1000 } },
      }
    : { ...common, allowed_payment_method_types: ['card'], payment_method: token };
}

export function createStripeGateway(stripe: Stripe): PaymentGateway {
  /** A listagem é consistente na hora; a busca por metadata do Stripe pode atrasar até um minuto. */
  async function findByOrder({ orderId, createdAt }: ChargeRequest) {
    const since = Math.floor(new Date(createdAt).getTime() / 1000) - 60;
    const { data } = await guard(() => stripe.paymentIntents.list({ created: { gte: since }, limit: RECENT_INTENTS }));
    return data.find((intent) => intent.metadata.order_id === orderId);
  }

  const getStatus = (reference: string) =>
    guard(async () => mapIntent(await stripe.paymentIntents.retrieve(reference)));

  return {
    async charge(request) {
      try {
        const intent = await guard(() =>
          stripe.paymentIntents.create(chargeParams(request), { idempotencyKey: `charge-order-${request.orderId}` }),
        );
        return mapIntent(intent);
      } catch (error) {
        if (error instanceof Stripe.errors.StripeCardError)
          return {
            status: 'Rejected',
            reference: error.payment_intent?.id,
            reason: translateDecline(error.decline_code ?? error.code),
          };
        // a tentativa anterior chegou ao Stripe com outro token, ou ainda está em curso: recusar aqui poderia cancelar
        // um pedido já pago. Vale a cobrança que existe; sem nenhuma, segue pendente até o webhook ou o prazo
        if (error instanceof Stripe.errors.StripeIdempotencyError) {
          const existing = await findByOrder(request);
          return existing ? mapIntent(existing) : { status: 'Pending' };
        }
        if (error instanceof Stripe.errors.StripeInvalidRequestError) {
          console.warn(`[stripe] cobrança do pedido ${request.orderId} recusada: ${error.code ?? error.type}`);
          return { status: 'Rejected', reference: error.payment_intent?.id, reason: translateDecline(error.code) };
        }
        // chave inválida ou sem permissão: o Stripe nem tentou cobrar, então a reserva volta na hora
        if (
          error instanceof Stripe.errors.StripeAuthenticationError ||
          error instanceof Stripe.errors.StripePermissionError
        ) {
          console.error(`[stripe] confira STRIPE_SECRET_KEY: ${error.type}`);
          return { status: 'Rejected', reason: PROVIDER_UNAVAILABLE };
        }
        throw error;
      }
    },

    getStatus,

    async cancel(reference, reason) {
      try {
        const intent = await guard(() =>
          stripe.paymentIntents.cancel(
            reference,
            { cancellation_reason: 'abandoned' },
            { idempotencyKey: `cancel-${reference}` },
          ),
        );
        return mapIntent(intent, reason);
      } catch (error) {
        if (error instanceof Stripe.errors.StripeInvalidRequestError) return getStatus(reference);
        throw error;
      }
    },

    async refund(reference) {
      try {
        await guard(() =>
          stripe.refunds.create({ payment_intent: reference }, { idempotencyKey: `refund-${reference}` }),
        );
      } catch (error) {
        if (error instanceof Stripe.errors.StripeError && error.code === 'charge_already_refunded') return;
        throw error;
      }
    },

    async getInstructions(reference) {
      const intent = await guard(() => stripe.paymentIntents.retrieve(reference));
      if (intent.status !== 'requires_action' || !intent.next_action) return null;

      const pix = intent.next_action.pix_display_qr_code;
      if (!pix) return { clientSecret: intent.client_secret, pix: null };
      return {
        clientSecret: null,
        pix: {
          copyPaste: pix.data,
          qrCodeImageUrl: pix.image_url_png,
          expiresAt: new Date(pix.expires_at * 1000).toISOString(),
          testPaymentUrl: intent.livemode ? null : pix.hosted_instructions_url,
        },
      };
    },
  };
}

// as novas tentativas são do withRetry; duas camadas multiplicariam a espera
export const createStripeClient = (secretKey: string) =>
  new Stripe(secretKey, { maxNetworkRetries: 0, timeout: REQUEST_TIMEOUT_MS });
