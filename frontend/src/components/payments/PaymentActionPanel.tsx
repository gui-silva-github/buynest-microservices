import { CopyOutlined, ExportOutlined } from '@ant-design/icons';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Button, QRCode, Space, Typography } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { paymentKeys } from '@/api/endpoints/payments';
import { useStripeConfig } from '@/hooks/useStripeConfig';
import type { OrderPayment, PixInstructions } from '@/types/payments';
import { formatDateTime } from '@/utils/format';

/**
 * Pagamento pendente que depende do CLIENTE:
 *  - Cartão com 3D Secure → abre a autenticação do banco (stripe.handleNextAction)
 *  - Pix → mostra o QR Code e o copia e cola
 * O resultado não é decidido aqui: o Stripe avisa o backend (webhook) → saga → WebSocket → esta tela.
 */
export function PaymentActionPanel({ payment }: { payment: OrderPayment }) {
  const { instructions } = payment;
  if (payment.status !== 'Pending' || !instructions) return null;

  if (instructions.pix) return <PixPanel pix={instructions.pix} />;
  return instructions.clientSecret ? (
    <CardAuthentication orderId={payment.orderId} clientSecret={instructions.clientSecret} />
  ) : null;
}

function PixPanel({ pix }: { pix: PixInstructions }) {
  const { t } = useTranslation();

  return (
    <Space direction="vertical" align="center" style={{ width: '100%', marginTop: 12 }}>
      <Typography.Text strong>{t('checkout.pixTitle')}</Typography.Text>
      {/* sempre preto no branco: vários apps de banco não leem QR Code invertido */}
      <QRCode value={pix.copyPaste} size={200} bordered={false} color="#000000" bgColor="#ffffff" />
      <Typography.Text type="secondary">{t(pix.testPaymentUrl ? 'checkout.pixTestHint' : 'checkout.pixHint')}</Typography.Text>
      <Typography.Paragraph
        code
        copyable={{ icon: <CopyOutlined />, text: pix.copyPaste }}
        ellipsis={{ rows: 2 }}
        style={{ maxWidth: 320, marginBottom: 0 }}
      >
        {pix.copyPaste}
      </Typography.Paragraph>
      {pix.expiresAt && (
        <Typography.Text type="secondary">
          {t('checkout.pixExpiresAt', { date: formatDateTime(pix.expiresAt) })}
        </Typography.Text>
      )}
      {pix.testPaymentUrl && (
        <Button
          type="primary"
          icon={<ExportOutlined />}
          href={pix.testPaymentUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('checkout.pixSimulate')}
        </Button>
      )}
    </Space>
  );
}

function CardAuthentication({ orderId, clientSecret }: { orderId: string; clientSecret: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { stripePromise } = useStripeConfig();
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message?: string } | null>(null);
  const autoStarted = useRef(false);

  const authenticate = useCallback(async () => {
    const stripe = await stripePromise;
    if (!stripe) return;

    setRunning(true);
    setResult(null);
    // abre o desafio do banco num modal do Stripe; ao terminar, o Stripe avisa o backend por webhook
    const { error } = await stripe.handleNextAction({ clientSecret });
    setRunning(false);
    setResult(error ? { ok: false, message: error.message } : { ok: true });
    void queryClient.invalidateQueries({ queryKey: paymentKeys.byOrder(orderId) });
  }, [stripePromise, clientSecret, queryClient, orderId]);

  // abre a autenticação sozinho assim que a tela sabe que ela é necessária
  useEffect(() => {
    if (stripePromise && !autoStarted.current) {
      autoStarted.current = true;
      void authenticate();
    }
  }, [stripePromise, authenticate]);

  if (result?.ok)
    return <Alert style={{ marginTop: 12 }} type="info" showIcon message={t('checkout.authDone')} />;

  return (
    <Alert
      style={{ marginTop: 12 }}
      type={result ? 'error' : 'warning'}
      showIcon
      message={result ? t('checkout.authFailed') : t('checkout.authRequired')}
      description={result?.message ?? t('checkout.authRequiredHint')}
      action={
        <Button type="primary" loading={running} onClick={() => void authenticate()}>
          {t('checkout.authenticate')}
        </Button>
      }
    />
  );
}