'use client';

import { WarningOutlined } from '@ant-design/icons';
import { Segmented, Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import { useApiList } from '@/hooks/api/useApiList';
import { formatDateTime } from '@/lib/format';
import { useNavigate } from '@/lib/navigation';
import { InventoryApi, inventoryKeys } from '../api';
import type { StockItem } from '../types';

type StockFilter = 'all' | 'below';

export function InventoryListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const list = useApiList<StockItem, { belowMinimum?: boolean }>({
    queryKey: inventoryKeys.list,
    fetcher: InventoryApi.list,
  });

  const columns = useMemo<ColumnsType<StockItem>>(
    () => [
      {
        title: t('common.sku'),
        dataIndex: 'sku',
        width: 140,
        render: (value: string) => <span className="bn-code">{value}</span>,
      },
      { title: t('inventory.product'), dataIndex: 'productName' },
      { title: t('inventory.onHand'), dataIndex: 'quantityOnHand', align: 'right' },
      { title: t('inventory.reserved'), dataIndex: 'quantityReserved', align: 'right' },
      {
        title: t('inventory.available'),
        dataIndex: 'quantityAvailable',
        align: 'right',
        render: (value: number, row) => (
          <Space>
            {row.isBelowMinimum && <WarningOutlined style={{ color: 'var(--bn-danger)' }} />}
            <strong>{value}</strong>
          </Space>
        ),
      },
      { title: t('inventory.minimum'), dataIndex: 'minimumQuantity', align: 'right' },
      {
        title: '',
        dataIndex: 'isBelowMinimum',
        render: (below: boolean) =>
          below ? <StatusTag value="belowMinimum" namespace="inventory" tone="error" /> : null,
      },
      { title: t('common.updatedAt'), dataIndex: 'updatedAt', render: formatDateTime },
    ],
    [t],
  );

  return (
    <>
      <PageHeader title={t('menu.inventory')} subtitle={t('inventory.subtitle')} />
      <DataTable<StockItem>
        columns={columns}
        list={list}
        onRowClick={(row) => navigate(`/inventory/${row.productId}`)}
        filters={
          <Segmented<StockFilter>
            className="bn-filter-segmented"
            value={list.filters.belowMinimum ? 'below' : 'all'}
            // undefined, e não false: "todos" não filtra
            onChange={(value) => list.setFilters({ belowMinimum: value === 'below' || undefined })}
            options={[
              { value: 'all', label: t('inventory.filterAll') },
              { value: 'below', label: t('inventory.onlyBelowMinimum'), icon: <WarningOutlined /> },
            ]}
          />
        }
      />
    </>
  );
}
