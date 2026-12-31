import type { Order, OrderStatus, OrderTimelineStep, OrderTimelineUpdatedEvent } from '@/features/orders/types';

const FINAL_STATUS: Partial<Record<OrderTimelineStep, OrderStatus>> = {
  OrderConfirmed: 'Confirmed',
  OrderCancelled: 'Cancelled',
};

/**
 * Junta ao pedido os passos que chegaram pelo Realtime e ainda não estão na cópia vinda da API.
 * O aviso já traz o passo completo: não é preciso buscar o pedido de novo a cada um.
 */
export function withLiveSteps(order: Order, events: OrderTimelineUpdatedEvent[]): Order {
  const known = new Set(order.timeline.map((entry) => entry.step));
  const fresh = events.filter((event) => event.orderId === order.id && !known.has(event.step));
  if (fresh.length === 0) return order;

  return {
    ...order,
    status: fresh.map((event) => FINAL_STATUS[event.step]).find(Boolean) ?? order.status,
    timeline: [...order.timeline, ...fresh.map(({ step, detail, occurredAt }) => ({ step, detail, occurredAt }))].sort(
      (a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
    ),
  };
}

/** Antes da cobrança (ou sem estoque) não há pagamento: consultar só renderia um 404. */
export const mayHavePayment = ({ status, timeline }: Order) =>
  !timeline.some((entry) => entry.step === 'StockReservationFailed') &&
  (status !== 'Pending' || timeline.some((entry) => entry.step === 'PaymentRequested'));
