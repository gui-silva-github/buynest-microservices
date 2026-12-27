import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ProductsApi, productKeys } from '@/api/endpoints/products';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import type { ChangeStatusDto, UpdateProductDto } from '@/types/catalog';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;

const INVALIDATE_KEYS = [productKeys.all];

/** Chamadas à API dos detalhes do produto: GET, PUT, PATCH status e DELETE. */
export function usePageData({ id, setEditing, setStatusOpen }: States) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const product = useApiQuery({
    queryKey: productKeys.detail(id),
    fetcher: () => ProductsApi.getById(id),
  });

  const update = useApiMutation<Omit<UpdateProductDto, 'version'>>({
    // a versão que a pessoa estava vendo: se alguém salvou depois, o backend responde 409 em vez de sobrescrever
    mutationFn: (dto) => ProductsApi.update(id, { ...dto, version: product.data!.version }),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('products.updated'),
    onSuccess: () => setEditing(false),
  });

  const changeStatus = useApiMutation<ChangeStatusDto>({
    mutationFn: (dto) => ProductsApi.changeStatus(id, dto),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('products.statusChanged'),
    formHandlesValidation: false,
    onSuccess: () => setStatusOpen(false),
  });

  const remove = useApiMutation({
    mutationFn: () => ProductsApi.remove(id),
    invalidateKeys: INVALIDATE_KEYS,
    successMessage: t('products.deleted'),
    onSuccess: () => navigate('/products', { replace: true }),
  });

  return { product, update, changeStatus, remove };
}
