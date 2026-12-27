import { useTranslation } from 'react-i18next';
import { ProductsApi, productKeys } from '@/api/endpoints/products';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import type { CreateProductDto } from '@/types/catalog';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;

/** Chamadas à API do cadastro de produto: POST. */
export function usePageData({ setCreatedId }: States) {
  const { t } = useTranslation();

  const create = useApiMutation<CreateProductDto, { id: string }>({
    mutationFn: ProductsApi.create,
    invalidateKeys: [productKeys.all],
    successMessage: t('products.created'),
    onSuccess: (result) => setCreatedId(result.id),
  });

  return { create };
}
