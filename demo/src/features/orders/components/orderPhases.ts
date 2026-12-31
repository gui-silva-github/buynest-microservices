import type { Order, OrderTimelineStep } from '@/features/orders/types';

export type PhaseState = 'done' | 'active' | 'error' | 'waiting';
export interface OrderPhase {
  key: 'received' | 'stock' | 'payment' | 'finish';
  state: PhaseState;
}

/**
 * Resume a linha do tempo do pedido em quatro fases. Depois de uma falha, a fase ativa é a última: o pedido está
 * compensando (devolvendo a reserva e cancelando), e não tentando a fase seguinte.
 */
export function orderPhases({ status, timeline }: Pick<Order, 'status' | 'timeline'>): OrderPhase[] {
  const steps = new Set<OrderTimelineStep>(timeline.map((entry) => entry.step));
  const confirmed = status === 'Confirmed';
  const cancelled = status === 'Cancelled';

  const outcome = (ok: OrderTimelineStep, failed: OrderTimelineStep): PhaseState => {
    if (steps.has(failed)) return 'error';
    return confirmed || steps.has(ok) ? 'done' : 'waiting';
  };

  const phases: OrderPhase[] = [
    { key: 'received', state: 'done' },
    { key: 'stock', state: outcome('StockReserved', 'StockReservationFailed') },
    { key: 'payment', state: outcome('PaymentApproved', 'PaymentRejected') },
    { key: 'finish', state: confirmed ? 'done' : cancelled ? 'error' : 'waiting' },
  ];

  if (status === 'Pending') {
    const failed = phases.some((phase) => phase.state === 'error');
    const active = failed ? phases[3] : phases.find((phase) => phase.state === 'waiting');
    if (active) active.state = 'active';
  }
  return phases;
}
