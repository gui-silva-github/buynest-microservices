import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { ORDER_STATUSES, type OrderListItem } from '@/types/orders';
import { formatCurrency, formatDateTime } from '@/utils/format';

/** Valores memorizados: colunas e opções do filtro de status. */
export function usePageView() {
  const { t } = useTranslation();

  const columns = useMemo<ColumnsType<OrderListItem>>(
    () => [
      {
        title: t('orders.number'),
        dataIndex: 'number',
        render: (value: string) => <span className="bn-code">{value}</span>,
      },
      { title: t('orders.customer'), dataIndex: 'customerName' },
      { title: t('orders.items'), dataIndex: 'itemsCount', align: 'right' },
      { title: t('orders.total'), dataIndex: 'total', align: 'right', render: formatCurrency },
      { title: t('orders.paymentMethod'), dataIndex: 'paymentMethod', render: (m: string) => t(`paymentMethod.${m}`) },
      { title: 'Status', dataIndex: 'status', render: (s: string) => <StatusTag value={s} /> },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
    ],
    [t],
  );

  const statusOptions = useMemo(() => ORDER_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })), [t]);

  return { columns, statusOptions };
}
