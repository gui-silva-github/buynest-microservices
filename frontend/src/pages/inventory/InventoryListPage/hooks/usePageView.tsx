import { WarningOutlined } from '@ant-design/icons';
import { Space } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import type { StockItem } from '@/types/inventory';
import { formatDateTime } from '@/utils/format';
import type { usePageData } from './usePageData';
import type { StockFilter } from './usePageActions';

type Api = ReturnType<typeof usePageData>;

/** Valores derivados e memorizados: colunas, opções e valor atual do filtro. */
export function usePageView({ list }: Api) {
  const { t } = useTranslation();

  const columns = useMemo<ColumnsType<StockItem>>(
    () => [
      {
        title: 'SKU',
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

  const filterOptions = useMemo(
    () => [
      { value: 'all' as StockFilter, label: t('inventory.filterAll') },
      { value: 'below' as StockFilter, label: t('inventory.onlyBelowMinimum'), icon: <WarningOutlined /> },
    ],
    [t],
  );

  const filterValue: StockFilter = list.filters.belowMinimum ? 'below' : 'all';

  return { columns, filterOptions, filterValue };
}
