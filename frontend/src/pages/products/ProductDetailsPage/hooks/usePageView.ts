import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { emptyProduct, productSchema, toFormValues } from '../../utils/productForm';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

/** Valores derivados e memorizados dos detalhes do produto. */
export function usePageView({ product }: Api) {
  const { t } = useTranslation();
  const data = product.data;

  const schema = useMemo(() => productSchema(t), [t]);

  // memorizado: com enableReinitialize, um objeto novo a cada render resetaria o formulário
  const initialValues = useMemo(() => (data ? toFormValues(data) : emptyProduct), [data]);

  const isBlocked = data?.status === 'Blocked';

  return { schema, initialValues, isBlocked };
}
