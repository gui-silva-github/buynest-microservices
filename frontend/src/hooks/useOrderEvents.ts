import { useEffect, useRef } from 'react';
import { filter, type Observable } from 'rxjs';
import { orderEvents$, orderTimeline$ } from '@/realtime/orderEvents';
import type { OrderStatusChangedEvent, OrderTimelineUpdatedEvent } from '@/types/orders';

/**
 * Assina um stream de eventos de pedidos enquanto o componente está montado.
 *   montar   (≈ ngOnInit)    → subscribe
 *   desmontar (≈ ngOnDestroy) → unsubscribe  (evita memory leak)
 * .pipe(filter(...)) deixa passar só os eventos que interessam (ex.: de um pedido específico).
 */
function useOrderStream<T extends { orderId: string }>(
  stream$: Observable<T>,
  onEvent: (event: T) => void,
  orderId?: string,
) {
  const callbackRef = useRef(onEvent);

  // mantém o callback mais recente sem reassinar o stream (ref não pode ser escrita durante o render)
  useEffect(() => {
    callbackRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    const subscription = stream$.pipe(filter((event) => !orderId || event.orderId === orderId)).subscribe({
      next: (event) => callbackRef.current(event),
      error: (error) => console.error('[realtime]', error),
    });

    return () => subscription.unsubscribe();
  }, [stream$, orderId]);
}

/** Pedido confirmado ou cancelado (estado final). */
export function useOrderEvents(onEvent: (event: OrderStatusChangedEvent) => void, orderId?: string) {
  useOrderStream(orderEvents$, onEvent, orderId);
}

/** Cada passo intermediário da saga, para a linha do tempo. */
export function useOrderTimelineEvents(
  onEvent: (event: OrderTimelineUpdatedEvent) => void,
  orderId?: string,
) {
  useOrderStream(orderTimeline$, onEvent, orderId);
}