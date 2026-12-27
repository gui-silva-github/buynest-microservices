import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { OrdersApi, orderKeys } from '@/api/endpoints/orders';
import { ProductsApi } from '@/api/endpoints/products';
import type { SearchPage } from '@/components/inputs';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import type { ProductListItem } from '@/types/catalog';
import type { PlaceOrderDto } from '@/types/orders';
import { formatCurrency } from '@/utils/format';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;

const SEARCH_PAGE_SIZE = 10;

/** Chamadas à API do novo pedido: busca de produtos ativos + POST do pedido. */
export function usePageData({ setCreatedId }: States) {
  const { t } = useTranslation();

  const place = useApiMutation<{ dto: PlaceOrderDto; idempotencyKey: string }, { id: string }>({
    mutationFn: ({ dto, idempotencyKey }) => OrdersApi.place(dto, idempotencyKey),
    invalidateKeys: [orderKeys.all],
    successMessage: t('orders.placed'),
    formHandlesValidation: false,
    onSuccess: (result) => setCreatedId(result.id),
  });

  // useCallback: referência estável → o InputWithSearch não refaz a busca a cada render
  const searchProducts = useCallback(async (term: string, pageIndex: number): Promise<SearchPage<ProductListItem>> => {
    const page = await ProductsApi.list({
      pageIndex,
      pageSize: SEARCH_PAGE_SIZE,
      search: term || undefined,
      status: 'Active',
    });

    return {
      options: page.items.map((p) => ({
        value: p.id,
        label: `${p.sku} · ${p.name} · ${formatCurrency(p.price)}`,
        data: p,
      })),
      hasMore: page.hasNextPage,
    };
  }, []);

  return { place, searchProducts };
}
