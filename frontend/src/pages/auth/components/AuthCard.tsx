import { LockOutlined, ShoppingCartOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Alert, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { AuthPreview } from './AuthPreview';

interface AuthCardProps {
  title: string;
  subtitle: string;
  error?: string | null;
  footer?: ReactNode;
  children: ReactNode;
}

/** Moldura comum das telas públicas (login e cadastro): painel da marca à esquerda, formulário à direita. */
export function AuthCard({ title, subtitle, error, footer, children }: AuthCardProps) {
  const { t } = useTranslation();

  return (
    <div className="bn-auth">
      <aside className="bn-auth-hero">
        <img className="bn-auth-logo" src="/brand/logo.png" alt="BuyNest" />
        <h1>
          {t('auth.heroTitle')} <span>{t('auth.heroHighlight')}</span>
        </h1>
        <ul>
          <li>
            <ShoppingCartOutlined /> {t('auth.featureCatalog')}
          </li>
          <li>
            <ThunderboltOutlined /> {t('auth.featureRealtime')}
          </li>
          <li>
            <LockOutlined /> {t('auth.featureSecure')}
          </li>
        </ul>
        <AuthPreview />
      </aside>

      <main className="bn-auth-form">
        <div className="bn-auth-theme">
          <ThemeToggle />
        </div>
        <div className="bn-auth-form-inner">
          <img className="bn-auth-mobile-logo" src="/brand/logo.png" alt="BuyNest" />
          <div style={{ marginBottom: 28 }}>
            <Typography.Title level={2} style={{ margin: 0 }}>
              {title}
            </Typography.Title>
            <Typography.Text type="secondary">{subtitle}</Typography.Text>
          </div>

          {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 20 }} />}

          {children}

          {footer && <div style={{ textAlign: 'center', marginTop: 24 }}>{footer}</div>}
        </div>
      </main>
    </div>
  );
}