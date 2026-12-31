import type { OrderStatus, OrderTimelineStep } from '@/features/orders/types';
import { orderPhases } from './orderPhases';

const states = (status: OrderStatus, ...steps: OrderTimelineStep[]) =>
  orderPhases({
    status,
    timeline: steps.map((step) => ({ step, detail: null, occurredAt: '2026-12-24T12:00:00Z' })),
  }).map((phase) => phase.state);

describe('orderPhases', () => {
  it('pedido recém-criado: o estoque está em andamento', () => {
    expect(states('Pending', 'OrderPlaced')).toEqual(['done', 'active', 'waiting', 'waiting']);
  });

  it('estoque reservado: o pagamento está em andamento', () => {
    expect(states('Pending', 'OrderPlaced', 'StockReserved')).toEqual(['done', 'done', 'active', 'waiting']);
  });

  it('confirmado: tudo concluído, mesmo que a linha do tempo ainda não tenha chegado inteira', () => {
    expect(states('Confirmed', 'OrderPlaced')).toEqual(['done', 'done', 'done', 'done']);
  });

  it('pagamento recusado: a última fase fica ativa enquanto a reserva é devolvida', () => {
    const steps: OrderTimelineStep[] = ['OrderPlaced', 'StockReserved', 'PaymentRejected'];
    expect(states('Pending', ...steps)).toEqual(['done', 'done', 'error', 'active']);
    expect(states('Cancelled', ...steps)).toEqual(['done', 'done', 'error', 'error']);
  });

  it('sem estoque: o pagamento nunca começa', () => {
    const steps: OrderTimelineStep[] = ['OrderPlaced', 'StockReservationFailed'];
    expect(states('Pending', ...steps)).toEqual(['done', 'error', 'waiting', 'active']);
    expect(states('Cancelled', ...steps)).toEqual(['done', 'error', 'waiting', 'error']);
  });
});
