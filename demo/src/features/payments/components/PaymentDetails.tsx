import { Descriptions, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PaymentActionPanel } from '@/features/payments/components/PaymentActionPanel';
import type { OrderPayment } from '@/features/payments/types';
import { formatDateTime, formatText } from '@/lib/format';
import { isStripePaymentIntent, stripeDashboardUrl } from '@/lib/stripe-browser';

interface PaymentDetailsProps {
  payment: OrderPayment | undefined;
  /** O pedido foi cancelado antes da cobrança. */
  noStock?: boolean;
}

/** Dados do pagamento do pedido (ou "aguardando" enquanto ele ainda não existe). */
export function PaymentDetails({ payment, noStock }: PaymentDetailsProps) {
  const { t } = useTranslation();

  if (!payment) return <Typography.Text type="secondary">{noStock ? '-' : t('orders.awaitingPayment')}</Typography.Text>;

  const reference = payment.providerReference;

  return (
    <>
      <Descriptions size="small" column={1}>
        <Descriptions.Item label={t('orders.paymentMethod')}>{t(`paymentMethod.${payment.method}`)}</Descriptions.Item>
        <Descriptions.Item label={t('common.status')}>
          <StatusTag value={payment.status} />
        </Descriptions.Item>
        <Descriptions.Item label={t('payments.provider')}>{payment.provider}</Descriptions.Item>
        <Descriptions.Item label={t('payments.reference')}>
          {isStripePaymentIntent(reference) ? (
            <Typography.Link href={stripeDashboardUrl(reference)} target="_blank" rel="noreferrer">
              {reference}
            </Typography.Link>
          ) : (
            formatText(reference)
          )}
        </Descriptions.Item>
        {payment.failureReason && (
          <Descriptions.Item label={t('payments.reason')}>{payment.failureReason}</Descriptions.Item>
        )}
        <Descriptions.Item label={t('common.createdAt')}>{formatDateTime(payment.createdAt)}</Descriptions.Item>
      </Descriptions>

      <PaymentActionPanel payment={payment} />
    </>
  );
}
