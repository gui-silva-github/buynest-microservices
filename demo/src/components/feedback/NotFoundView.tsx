'use client';

import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@/lib/navigation';

export function NotFoundView() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Result
      status="404"
      title="404"
      subTitle={t('notFound')}
      extra={<Button onClick={() => navigate('/')}>{t('menu.dashboard')}</Button>}
    />
  );
}
