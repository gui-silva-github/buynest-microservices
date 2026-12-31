import { useEffect, useEffectEvent } from 'react';
import { orderStatusStream, orderTimelineStream } from './events';
import type { OrderStatusChangedEvent, OrderTimelineUpdatedEvent } from './types';

/** Pedido confirmado ou cancelado, de qualquer pessoa da empresa. */
export function useOrderEvents(onEvent: (event: OrderStatusChangedEvent) => void) {
  const handler = useEffectEvent(onEvent);
  useEffect(() => orderStatusStream.subscribe((event) => handler(event)), []);
}

/** Cada passo da linha do tempo de um pedido. */
export function useOrderTimelineEvents(orderId: string, onEvent: (event: OrderTimelineUpdatedEvent) => void) {
  const handler = useEffectEvent(onEvent);
  useEffect(
    () =>
      orderTimelineStream.subscribe((event) => {
        if (event.orderId === orderId) handler(event);
      }),
    [orderId],
  );
}
