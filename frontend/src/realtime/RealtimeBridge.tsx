import { useQueryClient } from '@tanstack/react-query';
import { App } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { inventoryKeys } from '@/api/endpoints/inventory';
import { orderKeys } from '@/api/endpoints/orders';
import { paymentKeys } from '@/api/endpoints/payments';
import { sessionStore } from '@/auth/sessionStore';
import { useAuth } from '@/contexts/AuthContext';
import { useOrderEvents } from '@/hooks/useOrderEvents';
import { startOrderEvents, stopOrderEvents } from './orderEvents';

/**
 * Conecta o WebSocket quando há login e, a cada evento, invalida os caches afetados
 * (pedidos, pagamentos, estoque) e mostra uma notificação. Consistência eventual na UI.
 */
export function RealtimeBridge() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const { notification } = App.useApp();
  const { t } = useTranslation();

  useEffect(() => {
    if (!isAuthenticated) return;
    // função, e não o token: ele muda a cada poucos minutos, e a conexão continua a mesma
    void startOrderEvents(sessionStore.getFreshToken);
    return () => {
      void stopOrderEvents();
    };
  }, [isAuthenticated]);

  useOrderEvents((event) => {
    void queryClient.invalidateQueries({ queryKey: orderKeys.all });
    void queryClient.invalidateQueries({ queryKey: paymentKeys.all });
    void queryClient.invalidateQueries({ queryKey: inventoryKeys.all });

    const confirmed = event.status === 'Confirmed';
    notification[confirmed ? 'success' : 'warning']({
      message: t(confirmed ? 'realtime.orderConfirmed' : 'realtime.orderCancelled', { number: event.number }),
      // o motivo vem do backend como frase com ponto final; nos toasts o padrão é "!"
      description: event.reason?.replace(/\.$/, '!'),
      placement: 'bottomRight',
    });
  });

  return null;
}