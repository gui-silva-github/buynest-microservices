import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { OrdersApi, orderKeys } from '@/api/endpoints/orders';
import { PaymentsApi, paymentKeys } from '@/api/endpoints/payments';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { useOrderTimelineEvents } from '@/hooks/useOrderEvents';
import { useStripeConfig } from '@/hooks/useStripeConfig';
import type { OrderTimelineUpdatedEvent } from '@/types/orders';
import { mayHavePayment, withLiveSteps } from '../utils';

/** Plano B se o WebSocket cair: enquanto pendente, confere o pedido periodicamente. */
const ORDER_FALLBACK_POLL_MS = 15_000;
/** O pagamento nasce no meio da saga (assíncrono) → busca até ele existir. */
const PAYMENT_POLL_MS = 2000;
/** Já com o QR Code na tela, basta conferir de vez em quando (cada consulta pode ir ao provedor). */
const PAYMENT_WAITING_POLL_MS = 10_000;

/**
 * Chamadas à API dos detalhes do pedido: pedido, pagamento e config do Stripe.
 * Cada passo da saga chega pelo WebSocket e entra direto na tela, sem nova busca. No fim (confirmado ou cancelado),
 * o RealtimeBridge invalida o cache e o pedido e o pagamento são buscados uma última vez.
 */
export function usePageData() {
  const { id = '' } = useParams();
  const [liveSteps, setLiveSteps] = useState<OrderTimelineUpdatedEvent[]>([]);

  useOrderTimelineEvents((event) => setLiveSteps((steps) => [...steps, event]), id);

  const orderQuery = useApiQuery({
    queryKey: orderKeys.detail(id),
    fetcher: () => OrdersApi.getById(id),
    refetchInterval: (query) => (query.state.data?.status === 'Pending' ? ORDER_FALLBACK_POLL_MS : false),
  });

  const order = useMemo(
    () => orderQuery.data && withLiveSteps(orderQuery.data, liveSteps),
    [orderQuery.data, liveSteps],
  );

  const payment = useApiQuery({
    queryKey: paymentKeys.byOrder(id),
    fetcher: () => PaymentsApi.byOrder(id),
    enabled: !!order && mayHavePayment(order),
    // o pedido pode ser decidido antes de esta cópia do pagamento: continua até os dois saírem de "Pendente"
    refetchInterval: (query) => {
      const current = query.state.data;
      if (order?.status !== 'Pending' && current?.status !== 'Pending') return false;
      return current?.instructions ? PAYMENT_WAITING_POLL_MS : PAYMENT_POLL_MS;
    },
  });

  const { config: stripeConfig } = useStripeConfig();

  return {
    order: { data: order, isLoading: orderQuery.isLoading, error: orderQuery.error },
    payment,
    stripeConfig,
  };
}
