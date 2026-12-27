import { InventoryApi, inventoryKeys } from '@/api/endpoints/inventory';
import { useApiList } from '@/hooks/api/useApiList';
import type { StockItem } from '@/types/inventory';

/** Chamadas à API da listagem de estoque: GET paginado com filtro "abaixo do mínimo". */
export function usePageData() {
  const list = useApiList<StockItem, { belowMinimum?: boolean }>({
    queryKey: inventoryKeys.list,
    fetcher: InventoryApi.list,
  });

  return { list };
}
