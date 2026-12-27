import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { OrderItem } from '@/types/orders';
import { formatCurrency } from '@/utils/format';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

/** Valores derivados e memorizados dos detalhes do pedido. */
export function usePageView({ order }: Api) {
  const { t } = useTranslation();

  const itemColumns = useMemo<ColumnsType<OrderItem>>(
    () => [
      { title: 'SKU', dataIndex: 'sku', render: (value: string) => <span className="bn-code">{value}</span> },
      { title: t('inventory.product'), dataIndex: 'productName' },
      { title: t('products.price'), dataIndex: 'unitPrice', align: 'right', render: formatCurrency },
      { title: t('inventory.quantity'), dataIndex: 'quantity', align: 'right' },
      { title: t('orders.subtotal'), dataIndex: 'subtotal', align: 'right', render: formatCurrency },
    ],
    [t],
  );

  const isPending = order.data?.status === 'Pending';

  return { itemColumns, isPending };
}
