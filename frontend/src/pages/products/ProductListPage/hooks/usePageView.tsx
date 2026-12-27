import { DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { Button, Space, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ProductCell } from '@/components/catalog/ProductCell';
import { StatusTag } from '@/components/feedback/StatusTag';
import { useAuth } from '@/contexts/AuthContext';
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES, type ProductListItem } from '@/types/catalog';
import { formatCurrency, formatDateTime } from '@/utils/format';
import type { usePageActions } from './usePageActions';

type Actions = ReturnType<typeof usePageActions>;

/** Valores derivados e memorizados: colunas e opções dos filtros. */
export function usePageView({ handleView, handleDelete, stopRowClick }: Actions) {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const columns = useMemo<ColumnsType<ProductListItem>>(
    () => [
      {
        title: 'SKU',
        dataIndex: 'sku',
        width: 140,
        render: (value: string) => <span className="bn-code">{value}</span>,
      },
      {
        title: t('products.name'),
        dataIndex: 'name',
        render: (name: string, row) => (
          <ProductCell name={name} category={row.category}>
            {row.isFeatured && <span className="bn-featured">{t('products.featuredTag')}</span>}
          </ProductCell>
        ),
      },
      { title: t('products.category'), dataIndex: 'category', render: (c: string) => t(`category.${c}`) },
      { title: t('products.price'), dataIndex: 'price', align: 'right', render: formatCurrency },
      { title: 'Status', dataIndex: 'status', render: (s: string) => <StatusTag value={s} /> },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
      {
        title: '',
        key: 'actions',
        width: 100,
        render: (_, row) => (
          <Space onClick={stopRowClick}>
            <Tooltip title={t('actions.view')}>
              <Button type="text" icon={<EyeOutlined />} onClick={() => handleView(row)} />
            </Tooltip>
            {isAdmin && (
              <Tooltip title={t('actions.delete')}>
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => handleDelete(row)} />
              </Tooltip>
            )}
          </Space>
        ),
      },
    ],
    [t, isAdmin, handleView, handleDelete, stopRowClick],
  );

  const statusOptions = useMemo(
    () => PRODUCT_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) })),
    [t],
  );

  const categoryOptions = useMemo(
    () => PRODUCT_CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) })),
    [t],
  );

  return { columns, statusOptions, categoryOptions };
}
