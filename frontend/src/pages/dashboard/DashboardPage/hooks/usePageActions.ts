import { useCallback } from 'react';
import { useOrderEvents } from '@/hooks/useOrderEvents';
import type { OrderStatusChangedEvent } from '@/types/orders';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;

const MAX_LIVE_EVENTS = 8;

/** Handlers do dashboard: alimenta o feed com os eventos de pedidos vindos do WebSocket. */
export function usePageActions({ setEvents }: States) {
  const handleOrderEvent = useCallback(
    (event: OrderStatusChangedEvent) =>
      setEvents((prev) => [{ ...event, at: new Date() }, ...prev].slice(0, MAX_LIVE_EVENTS)),
    [setEvents],
  );

  useOrderEvents(handleOrderEvent);

  return { handleOrderEvent };
}
