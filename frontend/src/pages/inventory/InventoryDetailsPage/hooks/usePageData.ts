import { useTranslation } from 'react-i18next';
import { InventoryApi, inventoryKeys } from '@/api/endpoints/inventory';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { useApiList } from '@/hooks/api/useApiList';
import type { RegisterMovementDto, StockMovement } from '@/types/inventory';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;

const INVALIDATE_KEYS = [inventoryKeys.all];

/** Chamadas à API dos detalhes do estoque: saldo, movimentações, nova movimentação e mínimo. */
export function usePageData({ productId, setMovementOpen }: States) {
  const { t } = useTranslation();

  const item = useApiQuery({
    queryKey: inventoryKeys.detail(productId),
    fetcher: () => InventoryApi.getByProduct(productId),
  });

  const movements = useApiList<StockMovement>({
    queryKey: (params) => inventoryKeys.movements(productId, params),
    fetcher: (params) => InventoryApi.movements(productId, params),
  });

  const register = useApiMutation<RegisterMovementDto>({
    mutationFn: (dto) => InventoryApi.registerMovement(productId, dto),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('inventory.movementSaved'),
    onSuccess: () => setMovementOpen(false),
  });

  const setMinimum = useApiMutation<number>({
    mutationFn: (minimum) => InventoryApi.setMinimum(productId, minimum),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('inventory.minimumSaved'),
  });

  return { item, movements, register, setMinimum };
}
