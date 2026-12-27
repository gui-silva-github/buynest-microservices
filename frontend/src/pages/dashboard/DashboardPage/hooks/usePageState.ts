import { useState } from 'react';
import type { OrderStatusChangedEvent } from '@/types/orders';

export type LiveEvent = OrderStatusChangedEvent & { at: Date };

/** Estado local do dashboard: feed dos últimos eventos em tempo real. */
export function usePageState() {
  const [events, setEvents] = useState<LiveEvent[]>([]);

  return { events, setEvents };
}
