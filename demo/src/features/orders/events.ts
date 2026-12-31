import type { OrderStatusChangedEvent, OrderTimelineUpdatedEvent } from './types';

type Listener<T> = (event: T) => void;

function createStream<T>() {
  const listeners = new Set<Listener<T>>();
  return {
    emit: (event: T) => listeners.forEach((listener) => listener(event)),
    subscribe: (listener: Listener<T>) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** O RealtimeBridge publica aqui; as telas assinam. Só existe no navegador. */
export const orderStatusStream = createStream<OrderStatusChangedEvent>();
export const orderTimelineStream = createStream<OrderTimelineUpdatedEvent>();
