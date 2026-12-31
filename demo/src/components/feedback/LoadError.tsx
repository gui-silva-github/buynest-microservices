import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import type { ApiError } from '@/lib/http/client';

/** Falha ao carregar uma tela de detalhe: 404 é definitivo; o resto pode ser tentado de novo. */
export function LoadError({ error, onRetry }: { error: ApiError | null; onRetry: () => void }) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const missing = error?.status === 404;
  return (
    <Result
      status={missing ? '404' : 'error'}
      title={error ? errorMessage(error) : t('errors.title')}
      extra={!missing && <Button onClick={onRetry}>{t('actions.retry')}</Button>}
    />
  );
}
