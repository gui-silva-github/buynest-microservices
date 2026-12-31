import { handleStripeWebhook } from '@/features/payments/webhook';
import { env } from '@/lib/env';
import { toErrorResponse } from '@/lib/http/errors';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Quem chama é o Stripe: sem sessão e sem checagem de origem. A autenticação é a assinatura do corpo cru. */
export async function POST(request: Request) {
  const secret = env().STRIPE_WEBHOOK_SECRET;
  if (!secret || !env().STRIPE_SECRET_KEY) return new Response(null, { status: 404 });
  try {
    return await handleStripeWebhook(await request.text(), request.headers.get('stripe-signature'), secret);
  } catch (error) {
    return toErrorResponse(error);
  }
}
