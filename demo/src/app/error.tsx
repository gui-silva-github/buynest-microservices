'use client';

import { Button, Result } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  const { t } = useTranslation();
  useEffect(() => console.error(error), [error]);
  return (
    <Result
      status="error"
      title={t('errors.title')}
      subTitle={t('apiErrors.internal_error')}
      extra={<Button onClick={reset}>{t('actions.retry')}</Button>}
    />
  );
}
