import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { camelize } from '@/lib/http/case';
import { fromDatabase, notFound } from '@/lib/http/errors';
import { toLikePattern, toPagedResult, toRange } from '@/lib/http/paging';
import { rpc, rpcWithRetry, type PageData } from '@/lib/http/rpc';
import { env } from '@/lib/env';
import { gatewayFor } from '@/lib/payments';
import { EXPIRED, PROVIDER_UNAVAILABLE } from '@/lib/payments/decline-reasons';
import { TEST_CARDS } from '@/lib/payments/fake';
import { PENDING_TIMEOUT_MS, ProviderUnavailableError, withRetry, type GatewayResult } from '@/lib/payments/gateway';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { paymentQuerySchema } from './schemas';
import type { CheckoutConfig, OrderPayment, Payment, PaymentInstructions, PaymentStatus } from './types';

const PAYMENT_COLUMNS =
  'id, tenant_id, order_id, amount, method, provider, status, provider_reference, failure_reason, created_at, updated_at';
const RECONCILE_BATCH = 50;

export type PaymentRecord = Payment & { tenantId: string };

export async function listPayments(db: SupabaseClient, query: z.output<typeof paymentQuerySchema>) {
  const isOrderId = z.guid().safeParse(query.search).success;
  const data = await rpc<PageData>(db, 'list_payments', {
    p_search: isOrderId ? null : toLikePattern(query.search),
    p_order_id: isOrderId ? query.search : null,
    p_status: query.status ?? null,
    p_method: query.method ?? null,
    ...toRange(query),
  });
  return toPagedResult<Payment>(data, query);
}

export async function findPayment(
  db: SupabaseClient,
  column: 'order_id' | 'provider_reference',
  value: string,
): Promise<PaymentRecord | null> {
  const { data, error } = await db.from('payments').select(PAYMENT_COLUMNS).eq(column, value).limit(1).maybeSingle();
  if (error) throw fromDatabase(error);
  return data ? (camelize(data) as PaymentRecord) : null;
}

/**
 * Grava a decisão do provedor. Se o banco já tinha recusado (prazo vencido, por exemplo) e o dinheiro entrou depois,
 * estorna: o pedido está cancelado e a reserva, devolvida.
 */
export async function applyResult(
  payment: Pick<PaymentRecord, 'orderId' | 'provider' | 'providerReference'>,
  result: GatewayResult,
): Promise<PaymentStatus | null> {
  const final = await rpcWithRetry<PaymentStatus | null>(supabaseAdmin(), 'apply_payment_result', {
    p_order_id: payment.orderId,
    p_status: result.status,
    p_reference: result.reference ?? null,
    p_reason: result.reason ?? null,
  });

  const reference = result.reference ?? payment.providerReference;
  if (final === 'Rejected' && result.status === 'Approved' && reference) {
    console.warn(`[payments] pedido ${payment.orderId} pago depois de recusado; estornando ${reference}`);
    await withRetry(() => gatewayFor(payment.provider).refund(reference));
  }
  return final;
}

/** Cobra fora de qualquer transação: nenhuma trava do banco espera o provedor. */
export async function chargeOrder(payment: PaymentRecord, token: string | undefined) {
  let result: GatewayResult;
  try {
    result = await withRetry(() =>
      gatewayFor(payment.provider).charge({
        orderId: payment.orderId,
        tenantId: payment.tenantId,
        amount: payment.amount,
        method: payment.method,
        token,
        createdAt: payment.createdAt,
      }),
    );
  } catch (error) {
    if (!(error instanceof ProviderUnavailableError)) throw error;
    console.error(`[payments] provedor indisponível no pedido ${payment.orderId}`);
    result = { status: 'Rejected', reason: PROVIDER_UNAVAILABLE };
  }
  await applyResult(payment, result);
}

const isExpired = (payment: Payment) => Date.now() - new Date(payment.createdAt).getTime() >= PENDING_TIMEOUT_MS;

/** Pergunta ao Stripe como está a cobrança. O prazo e o Pix do Fake ficam com settle_due_payments, no banco. */
async function syncWithProvider(payment: PaymentRecord) {
  const reference = payment.providerReference;
  if (payment.status !== 'Pending' || payment.provider !== 'Stripe' || !reference) return;

  const gateway = gatewayFor(payment.provider);
  // vencido: cancela lá ANTES de recusar aqui. Pago no último segundo, o resultado vem Approved
  const result = isExpired(payment) ? await gateway.cancel(reference, EXPIRED) : await gateway.getStatus(reference);
  if (result.status !== 'Pending') await applyResult(payment, result);
}

export async function getOrderPayment(db: SupabaseClient, orderId: string): Promise<OrderPayment> {
  // com a sessão do usuário: pagamento de outra empresa não aparece e nada abaixo é executado
  const visible = await findPayment(db, 'order_id', orderId);
  if (!visible) throw notFound('Pagamento não encontrado.');

  let payment = visible;
  let instructions: PaymentInstructions | null = null;

  if (payment.status === 'Pending') {
    try {
      await rpcWithRetry(supabaseAdmin(), 'settle_due_payments', { p_order_id: orderId });
      await syncWithProvider(payment);
      payment = (await findPayment(db, 'order_id', orderId)) ?? visible;
      if (payment.status === 'Pending' && payment.providerReference)
        instructions = await gatewayFor(payment.provider).getInstructions(payment.providerReference, payment.createdAt);
    } catch (error) {
      if (!(error instanceof ProviderUnavailableError)) throw error;
      // a tela continua funcionando sem o QR Code e consulta de novo em instantes
      console.warn(`[payments] provedor indisponível ao consultar o pedido ${orderId}`);
    }
  }

  const { tenantId: _tenantId, ...publicData } = payment;
  const expiresAt =
    payment.status === 'Pending'
      ? new Date(new Date(payment.createdAt).getTime() + PENDING_TIMEOUT_MS).toISOString()
      : null;
  return { ...publicData, expiresAt, instructions };
}

export const isPixAvailable = () => env().PAYMENT_PROVIDER === 'Fake' || env().STRIPE_PIX_ENABLED;

export function getCheckoutConfig(): CheckoutConfig {
  const isStripe = env().PAYMENT_PROVIDER === 'Stripe';
  return {
    provider: env().PAYMENT_PROVIDER,
    publishableKey: (isStripe && env().NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) || null,
    currency: 'brl',
    testMode: true, // chaves live são recusadas ao iniciar
    pixEnabled: isPixAvailable(),
    testCards: isStripe ? [] : TEST_CARDS,
  };
}

/** Rede de segurança diária: cobre webhook perdido. Um pagamento com erro não impede os outros. */
export async function reconcilePayments() {
  const db = supabaseAdmin();
  const settled = await rpcWithRetry<number>(db, 'settle_due_payments', {});

  const { data, error } = await db
    .from('payments')
    .select(PAYMENT_COLUMNS)
    .eq('status', 'Pending')
    .eq('provider', 'Stripe')
    .not('provider_reference', 'is', null)
    .order('created_at')
    .limit(RECONCILE_BATCH);
  if (error) throw fromDatabase(error);

  const results = await Promise.allSettled((camelize(data) as PaymentRecord[]).map(syncWithProvider));
  const failed = results.filter((result) => result.status === 'rejected');
  failed.forEach((result) => console.error('[reconcile]', result.reason));
  return { settled, checked: results.length, failed: failed.length };
}
