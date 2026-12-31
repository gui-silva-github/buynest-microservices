import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { inventoryKeys } from '@/features/inventory/api';
import { paymentKeys } from '@/features/payments/api';
import { supabaseBrowser } from '@/lib/supabase/client';
import { orderKeys } from '../api';
import { orderStatusStream, orderTimelineStream } from '../events';
import type { OrderStatus, OrderTimelineStep } from '../types';
import { useOrderEvents } from '../useOrderEvents';

interface OrderRow {
  id: string;
  number: string;
  status: OrderStatus;
  cancel_reason: string | null;
}

interface TimelineRow {
  order_id: string;
  step: OrderTimelineStep;
  detail: string | null;
  occurred_at: string;
}

/** Assina as mudanças do banco. A RLS decide o que chega: só linhas da própria empresa. */
export function RealtimeBridge() {
  const queryClient = useQueryClient();
  const { notification } = App.useApp();
  const { t } = useTranslation();

  useEffect(() => {
    const supabase = supabaseBrowser();
    let active = true;
    const channel = supabase
      .channel('orders')
      .on<OrderRow>('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders' }, ({ new: row, errors }) => {
        // sem autorização o Realtime avisa com a linha vazia: não é um cancelamento
        if (errors?.length || (row.status !== 'Confirmed' && row.status !== 'Cancelled')) return;
        orderStatusStream.emit({ orderId: row.id, number: row.number, status: row.status, reason: row.cancel_reason });
      })
      .on<TimelineRow>(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'order_timeline' },
        ({ new: row, errors }) => {
          if (errors?.length || !row.step) return;
          orderTimelineStream.emit({
            orderId: row.order_id,
            step: row.step,
            detail: row.detail,
            occurredAt: row.occurred_at,
          });
        },
      );
    // o token do usuário precisa estar pronto antes: sem ele o canal entra como anônimo e não recebe os dados
    void supabase.realtime.setAuth().then(() => {
      if (active) channel.subscribe();
    });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  useOrderEvents((event) => {
    void queryClient.invalidateQueries({ queryKey: orderKeys.all });
    void queryClient.invalidateQueries({ queryKey: paymentKeys.all });
    void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });

    const confirmed = event.status === 'Confirmed';
    notification[confirmed ? 'success' : 'warning']({
      key: event.orderId,
      title: t(confirmed ? 'realtime.orderConfirmed' : 'realtime.orderCancelled', { number: event.number }),
      // o motivo vem do servidor como frase com ponto final; nos avisos o padrão é "!"
      description: event.reason?.replace(/\.$/, '!'),
      placement: 'bottomRight',
    });
  });

  return null;
}
