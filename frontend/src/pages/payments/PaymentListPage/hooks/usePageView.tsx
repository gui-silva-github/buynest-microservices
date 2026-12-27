import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import type { Payment, PaymentStatus } from '@/types/payments';
import { formatCurrency, formatDateTime, formatText, shortId } from '@/utils/format';

const STATUSES: PaymentStatus[] = ['Pending', 'Approved', 'Rejected'];

/** Valores memorizados: colunas e opções do filtro de status. */
export function usePageView() {
  const { t } = useTranslation();

  const columns = useMemo<ColumnsType<Payment>>(
    () => [
      { title: t('payments.id'), dataIndex: 'id', render: shortId },
      { title: t('orders.number'), dataIndex: 'orderId', render: shortId },
      { title: t('orders.paymentMethod'), dataIndex: 'method', render: (m: string) => t(`paymentMethod.${m}`) },
      { title: t('payments.provider'), dataIndex: 'provider' },
      { title: t('payments.amount'), dataIndex: 'amount', align: 'right', render: formatCurrency },
      { title: 'Status', dataIndex: 'status', render: (s: string) => <StatusTag value={s} /> },
      { title: t('payments.reason'), dataIndex: 'failureReason', render: formatText },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
    ],
    [t],
  );

  const statusOptions = useMemo(() => STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })), [t]);

  return { columns, statusOptions };
}
