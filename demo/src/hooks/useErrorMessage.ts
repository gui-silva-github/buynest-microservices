import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/lib/http/client';

/** Erros gerais saem no idioma da tela; os de regra trazem do servidor o detalhe (SKU, saldo disponível...). */
export function useErrorMessage() {
  const { t, i18n } = useTranslation();
  return useCallback(
    (error: unknown) => {
      const key = `apiErrors.${error instanceof ApiError ? error.code : 'internal_error'}`;
      if (i18n.exists(key)) return t(key);
      return (error instanceof Error && error.message) || t('apiErrors.internal_error');
    },
    [t, i18n],
  );
}
