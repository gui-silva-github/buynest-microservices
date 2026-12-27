import { useTranslation } from 'react-i18next';
import { ProductsApi, productKeys } from '@/api/endpoints/products';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { useApiList } from '@/hooks/api/useApiList';
import type { ProductCategory, ProductListItem, ProductStatus } from '@/types/catalog';

export type ProductListFilters = { status?: ProductStatus; category?: ProductCategory };

/** Chamadas à API da listagem de produtos: GET paginado + DELETE. */
export function usePageData() {
  const { t } = useTranslation();

  const list = useApiList<ProductListItem, ProductListFilters>({
    queryKey: productKeys.list,
    fetcher: ProductsApi.list,
  });

  const remove = useApiMutation<string>({
    mutationFn: ProductsApi.remove,
    invalidateKeys: [productKeys.all],
    successMessage: t('products.deleted'),
  });

  return { list, remove };
}
