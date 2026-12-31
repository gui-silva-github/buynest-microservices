import { InventoryApi, inventoryKeys } from '@/features/inventory/api';
import { OrdersApi, orderKeys } from '@/features/orders/api';
import { PaymentsApi, paymentKeys } from '@/features/payments/api';
import { ProductsApi, productKeys } from '@/features/products/api';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import type { ListParams } from '@/lib/http/types';

// só o totalCount interessa → pede 1 item por listagem
const ONE: ListParams = { pageIndex: 1, pageSize: 1 };
// aqui os itens também aparecem na tela
const TOP: ListParams = { pageIndex: 1, pageSize: 5 };
const LOW_STOCK_PARAMS = { ...TOP, belowMinimum: true };
const PENDING_PARAMS = { ...ONE, status: 'Pending' };
const CONFIRMED_PARAMS = { ...ONE, status: 'Confirmed' };
const CANCELLED_PARAMS = { ...ONE, status: 'Cancelled' };

/** Totais, últimos pedidos e itens abaixo do mínimo. */
export function useDashboardData() {
  const products = useApiQuery({
    queryKey: productKeys.list(ONE),
    fetcher: () => ProductsApi.list(ONE),
  });

  const lowStock = useApiQuery({
    queryKey: inventoryKeys.list(LOW_STOCK_PARAMS),
    fetcher: () => InventoryApi.list(LOW_STOCK_PARAMS),
  });

  const recentOrders = useApiQuery({
    queryKey: orderKeys.list(TOP),
    fetcher: () => OrdersApi.list(TOP),
  });

  const pendingOrders = useApiQuery({
    queryKey: orderKeys.list(PENDING_PARAMS),
    fetcher: () => OrdersApi.list(PENDING_PARAMS),
  });

  const confirmedOrders = useApiQuery({
    queryKey: orderKeys.list(CONFIRMED_PARAMS),
    fetcher: () => OrdersApi.list(CONFIRMED_PARAMS),
  });

  const cancelledOrders = useApiQuery({
    queryKey: orderKeys.list(CANCELLED_PARAMS),
    fetcher: () => OrdersApi.list(CANCELLED_PARAMS),
  });

  const pendingPayments = useApiQuery({
    queryKey: paymentKeys.list(PENDING_PARAMS),
    fetcher: () => PaymentsApi.list(PENDING_PARAMS),
  });

  return { products, lowStock, recentOrders, pendingOrders, confirmedOrders, cancelledOrders, pendingPayments };
}
