import type { Order, OrderTimelineStep, OrderTimelineUpdatedEvent } from '@/features/orders/types';
import { mayHavePayment, withLiveSteps } from './live-steps';

const at = (second: number) => `2026-12-23T20:00:0${second}Z`;
const entry = (step: OrderTimelineStep, second: number) => ({ step, detail: null, occurredAt: at(second) });
const event = (step: OrderTimelineStep, second: number, orderId = 'o1'): OrderTimelineUpdatedEvent => ({
  ...entry(step, second),
  orderId,
});
const order = (...timeline: Order['timeline']) => ({ id: 'o1', status: 'Pending', timeline }) as Order;

describe('withLiveSteps', () => {
  it('acrescenta em ordem só os passos novos deste pedido', () => {
    const merged = withLiveSteps(order(entry('OrderPlaced', 1)), [
      event('PaymentRequested', 3),
      event('StockReserved', 2),
      event('OrderPlaced', 1),
      event('OrderCancelled', 4, 'outro'),
    ]);
    expect(merged.timeline.map((e) => e.step)).toEqual(['OrderPlaced', 'StockReserved', 'PaymentRequested']);
    expect(merged.status).toBe('Pending');
  });

  it('o passo final já muda o status', () => {
    expect(withLiveSteps(order(), [event('OrderConfirmed', 5)]).status).toBe('Confirmed');
    expect(withLiveSteps(order(), [event('OrderCancelled', 5)]).status).toBe('Cancelled');
  });
});

describe('mayHavePayment', () => {
  it('só depois de a cobrança ser solicitada, e nunca sem estoque', () => {
    expect(mayHavePayment(order(entry('OrderPlaced', 1)))).toBe(false);
    expect(mayHavePayment(order(entry('OrderPlaced', 1), entry('PaymentRequested', 2)))).toBe(true);
    expect(mayHavePayment({ ...order(entry('StockReservationFailed', 2)), status: 'Cancelled' })).toBe(false);
    expect(mayHavePayment({ ...order(), status: 'Confirmed' })).toBe(true);
  });
});
