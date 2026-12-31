import { CheckOutlined, LoadingOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

const DONE = ['OrderPlaced', 'StockReserved', 'PaymentRequested'] as const;

/** Ilustração da linha do tempo do pedido no painel da marca. Só enfeite: fica fora da leitura de tela. */
export function AuthPreview() {
  const { t } = useTranslation();

  return (
    <div className="bn-auth-preview" aria-hidden>
      <div className="bn-auth-preview-head">
        <strong>{t('auth.previewTitle')}</strong>
        <span className="bn-live">
          <span className="bn-live-dot" />
          {t('orders.timeline.liveBadge')}
        </span>
      </div>
      {DONE.map((step) => (
        <div key={step} className="bn-auth-preview-step">
          <CheckOutlined /> {t(`orders.timeline.steps.${step}`)}
        </div>
      ))}
      <div className="bn-auth-preview-step bn-auth-preview-now">
        <LoadingOutlined /> {t('orders.timeline.inProgress.processingPayment')}
      </div>
    </div>
  );
}
