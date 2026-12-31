import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { chargeOrder, findPayment, isPixAvailable } from '@/features/payments/server';
import { env } from '@/lib/env';
import { camelize } from '@/lib/http/case';
import { fromDatabase, HttpError, notFound } from '@/lib/http/errors';
import { toLikePattern, toPagedResult, toRange } from '@/lib/http/paging';
import { rpc, rpcWithRetry, type PageData } from '@/lib/http/rpc';
import { supabaseAdmin } from '@/lib/supabase/admin';
import type { orderQuerySchema, placeOrderSchema } from './schemas';
import type { Order, OrderListItem } from './types';

const ORDER_COLUMNS = `id, number, customer_id, customer_name, payment_method, status, total, cancel_reason, created_at, updated_at,
  items:order_items(product_id, sku, product_name, unit_price, quantity, subtotal),
  timeline:order_timeline(id, step, detail, occurred_at)`;

export async function listOrders(db: SupabaseClient, query: z.output<typeof orderQuerySchema>) {
  const data = await rpc<PageData>(db, 'list_orders', {
    p_search: toLikePattern(query.search),
    p_status: query.status ?? null,
    ...toRange(query),
  });
  return toPagedResult<OrderListItem>(data, query);
}

export async function getOrder(db: SupabaseClient, id: string): Promise<Order> {
  const { data, error } = await db
    .from('orders')
    .select(ORDER_COLUMNS)
    .eq('id', id)
    .order('product_name', { referencedTable: 'order_items' })
    .order('id', { referencedTable: 'order_timeline' })
    .maybeSingle();
  if (error) throw fromDatabase(error);
  if (!data) throw notFound('Pedido não encontrado.');

  const order = camelize(data);
  return {
    ...order,
    timeline: order.timeline.map(({ step, detail, occurredAt }) => ({ step, detail, occurredAt })),
  } as Order;
}

/**
 * Reserva o estoque no banco e só depois cobra. Repetir com a mesma Idempotency-Key devolve o mesmo pedido e, se a
 * cobrança não chegou a acontecer, retoma dela.
 */
export async function placeOrder(userId: string, dto: z.output<typeof placeOrderSchema>, idempotencyKey: string | null) {
  if (dto.paymentMethod === 'Pix' && !isPixAvailable())
    throw new HttpError(422, 'payment_method_unavailable', 'O Pix não está disponível no momento.');

  const admin = supabaseAdmin();
  const orderId = await rpcWithRetry<string>(admin, 'place_order', {
    p_user_id: userId,
    p_payment_method: dto.paymentMethod,
    p_items: dto.items,
    p_provider: env().PAYMENT_PROVIDER,
    p_idempotency_key: idempotencyKey,
  });

  // sem estoque não há pagamento; com referência, a cobrança já foi feita
  const payment = await findPayment(admin, 'order_id', orderId);
  if (payment?.status === 'Pending' && !payment.providerReference) await chargeOrder(payment, dto.paymentToken);
  return orderId;
}
