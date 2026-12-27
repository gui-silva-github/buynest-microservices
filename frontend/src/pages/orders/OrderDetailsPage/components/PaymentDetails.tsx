import { Descriptions, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PaymentActionPanel } from '@/components/payments/PaymentActionPanel';
import type { OrderPayment } from '@/types/payments';
import { formatDateTime, formatText } from '@/utils/format';
import { isStripePaymentIntent, stripeDashboardUrl } from '@/utils/stripe';

interface PaymentDetailsProps {
  payment: OrderPayment | undefined;
  stripeLiveMode?: boolean;
}

/** Dados do pagamento do pedido (ou "aguardando" enquanto a saga ainda não o criou). */
export function PaymentDetails({ payment, stripeLiveMode }: PaymentDetailsProps) {
  const { t } = useTranslation();

  if (!payment) return <Typography.Text type="secondary">{t('orders.awaitingPayment')}</Typography.Text>;

  const reference = payment.providerReference;

  return (
    <>
      <Descriptions size="small" column={1}>
        <Descriptions.Item label={t('orders.paymentMethod')}>{t(`paymentMethod.${payment.method}`)}</Descriptions.Item>
        <Descriptions.Item label="Status">
          <StatusTag value={payment.status} />
        </Descriptions.Item>
        <Descriptions.Item label={t('payments.provider')}>{payment.provider}</Descriptions.Item>
        <Descriptions.Item label={t('payments.reference')}>
          {isStripePaymentIntent(reference) ? (
            <Typography.Link href={stripeDashboardUrl(reference, stripeLiveMode)} target="_blank" rel="noreferrer">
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
