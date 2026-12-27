import { OrdersApi, orderKeys } from '@/api/endpoints/orders';
import { useApiList } from '@/hooks/api/useApiList';
import type { OrderListItem, OrderStatus } from '@/types/orders';

/** Chamadas à API da listagem de pedidos: GET paginado com filtro de status. */
export function usePageData() {
  const list = useApiList<OrderListItem, { status?: OrderStatus }>({
    queryKey: orderKeys.list,
    fetcher: OrdersApi.list,
  });

  return { list };
}
