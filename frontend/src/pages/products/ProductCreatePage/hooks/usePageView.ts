import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { productSchema } from '../../utils/productForm';

/** Valores memorizados: schema de validação (só recria quando o idioma muda). */
export function usePageView() {
  const { t } = useTranslation();

  const schema = useMemo(() => productSchema(t), [t]);

  return { schema };
}
