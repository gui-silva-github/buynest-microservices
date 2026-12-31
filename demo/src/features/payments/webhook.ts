import 'server-only';
import Stripe from 'stripe';
import { fromDatabase } from '@/lib/http/errors';
import { mapIntent } from '@/lib/payments/stripe';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { applyResult, findPayment } from './server';

const HANDLED = new Set(['payment_intent.succeeded', 'payment_intent.payment_failed', 'payment_intent.canceled']);
const UNIQUE_VIOLATION = '23505';

const reply = (status: number) => new Response(null, { status });

/** 2xx = recebido; qualquer outra resposta faz o Stripe reenviar mais tarde. */
export async function handleStripeWebhook(rawBody: string, signature: string | null, secret: string) {
  let event: Stripe.Event;
  try {
    event = await Stripe.webhooks.constructEventAsync(rawBody, signature ?? '', secret);
  } catch {
    console.warn('[webhook] assinatura inválida');
    return reply(400);
  }
  if (event.livemode) return reply(400);
  if (!HANDLED.has(event.type)) return reply(200);

  const db = supabaseAdmin();
  const { data: processed, error } = await db
    .from('processed_webhooks')
    .select('event_id')
    .eq('event_id', event.id)
    .maybeSingle();
  if (error) throw fromDatabase(error);
  if (processed) return reply(200);

  const intent = event.data.object as Stripe.PaymentIntent;
  const orderId = intent.metadata.order_id;
  // sem a referência gravada (queda entre a cobrança e o banco), o metadata ainda leva ao pedido
  const payment =
    (await findPayment(db, 'provider_reference', intent.id)) ??
    (orderId ? await findPayment(db, 'order_id', orderId) : null);
  if (!payment) return reply(404);

  await applyResult(payment, mapIntent(intent));

  // por último: se algo acima falhar, o reenvio do Stripe encontra o evento ainda não processado
  const { error: saveError } = await db
    .from('processed_webhooks')
    .insert({ event_id: event.id, payment_id: payment.id });
  if (saveError && saveError.code !== UNIQUE_VIOLATION) throw fromDatabase(saveError);
  return reply(200);
}
