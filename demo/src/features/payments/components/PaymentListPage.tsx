'use client';

import { Select } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { PaymentMethod } from '@/features/orders/types';
import { useApiList } from '@/hooks/api/useApiList';
import { formatCurrency, formatDateTime, formatText, shortId } from '@/lib/format';
import { useNavigate } from '@/lib/navigation';
import { paymentKeys, PaymentsApi } from '../api';
import type { Payment, PaymentStatus } from '../types';

const STATUSES: PaymentStatus[] = ['Pending', 'Approved', 'Rejected'];

export function PaymentListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const list = useApiList<Payment, { status?: PaymentStatus }>({
    queryKey: paymentKeys.list,
    fetcher: PaymentsApi.list,
  });

  const columns = useMemo<ColumnsType<Payment>>(
    () => [
      { title: t('payments.id'), dataIndex: 'id', render: shortId },
      { title: t('inventory.order'), dataIndex: 'orderId', render: shortId },
      {
        title: t('orders.paymentMethod'),
        dataIndex: 'method',
        render: (m: PaymentMethod) => t(`paymentMethod.${m}`),
      },
      { title: t('payments.provider'), dataIndex: 'provider' },
      { title: t('payments.amount'), dataIndex: 'amount', align: 'right', render: formatCurrency },
      { title: t('common.status'), dataIndex: 'status', render: (s: PaymentStatus) => <StatusTag value={s} /> },
      { title: t('payments.reason'), dataIndex: 'failureReason', render: formatText },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
    ],
    [t],
  );

  return (
    <>
      <PageHeader title={t('menu.payments')} subtitle={t('payments.subtitle')} />
      <DataTable<Payment>
        columns={columns}
        list={list}
        searchable={false}
        // o pagamento é exibido dentro do detalhe do pedido
        onRowClick={(row) => navigate(`/orders/${row.orderId}`)}
        filters={
          <Select<PaymentStatus>
            allowClear
            placeholder={t('common.status')}
            aria-label={t('common.status')}
            style={{ width: 160 }}
            value={list.filters.status}
            options={STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
            onChange={(status?: PaymentStatus) => list.setFilters({ status })}
          />
        }
      />
    </>
  );
}
