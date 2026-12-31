'use client';

import { PlusOutlined } from '@ant-design/icons';
import { Button, Select } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import { useApiList } from '@/hooks/api/useApiList';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { useNavigate } from '@/lib/navigation';
import { orderKeys, OrdersApi } from '../api';
import { ORDER_STATUSES, type OrderListItem, type OrderStatus, type PaymentMethod } from '../types';

export function OrderListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const list = useApiList<OrderListItem, { status?: OrderStatus }>({
    queryKey: orderKeys.list,
    fetcher: OrdersApi.list,
  });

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
      {
        title: t('orders.paymentMethod'),
        dataIndex: 'paymentMethod',
        render: (m: PaymentMethod) => t(`paymentMethod.${m}`),
      },
      { title: t('common.status'), dataIndex: 'status', render: (s: OrderStatus) => <StatusTag value={s} /> },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
    ],
    [t],
  );

  return (
    <>
      <PageHeader
        title={t('menu.orders')}
        subtitle={t('orders.subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/orders/new')}>
            {t('orders.new')}
          </Button>
        }
      />
      <DataTable<OrderListItem>
        columns={columns}
        list={list}
        onRowClick={(row) => navigate(`/orders/${row.id}`)}
        filters={
          <Select<OrderStatus>
            allowClear
            placeholder={t('common.status')}
            aria-label={t('common.status')}
            style={{ width: 160 }}
            value={list.filters.status}
            options={ORDER_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
            onChange={(status?: OrderStatus) => list.setFilters({ status })}
          />
        }
      />
    </>
  );
}
