'use client';

import { DeleteOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Select, Space, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PageHeader } from '@/components/layout/PageHeader';
import { useConfirmDelete } from '@/components/modals/useConfirmDelete';
import { DataTable } from '@/components/table/DataTable';
import { inventoryKeys } from '@/features/inventory/api';
import { useApiList } from '@/hooks/api/useApiList';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { useNavigate } from '@/lib/navigation';
import { productKeys, ProductsApi } from '../api';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  type ProductCategory,
  type ProductListItem,
  type ProductStatus,
} from '../types';
import { ProductCell } from './ProductCell';

type Filters = { status?: ProductStatus; category?: ProductCategory };

export function ProductListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const confirmDelete = useConfirmDelete();

  const list = useApiList<ProductListItem, Filters>({ queryKey: productKeys.list, fetcher: ProductsApi.list });
  const { mutateAsync: removeProduct } = useApiMutation<string>({
    mutationFn: ProductsApi.remove,
    invalidateKeys: [productKeys.all, inventoryKeys.all],
    successMessage: t('products.deleted'),
  });

  const columns = useMemo<ColumnsType<ProductListItem>>(
    () => [
      {
        title: t('common.sku'),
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
      { title: t('products.category'), dataIndex: 'category', render: (c: ProductCategory) => t(`category.${c}`) },
      { title: t('products.price'), dataIndex: 'price', align: 'right', render: formatCurrency },
      { title: t('common.status'), dataIndex: 'status', render: (s: ProductStatus) => <StatusTag value={s} /> },
      { title: t('common.createdAt'), dataIndex: 'createdAt', render: formatDateTime },
      {
        title: '',
        key: 'actions',
        width: 100,
        render: (_, row) => (
          // o clique nos botões não deve abrir a linha
          <Space onClick={(event) => event.stopPropagation()}>
            <Tooltip title={t('actions.view')}>
              <Button
                type="text"
                icon={<EyeOutlined />}
                aria-label={t('actions.view')}
                onClick={() => navigate(`/products/${row.id}`)}
              />
            </Tooltip>
            <Tooltip title={t('actions.delete')}>
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                aria-label={t('actions.delete')}
                onClick={() => confirmDelete(row.name, () => removeProduct(row.id))}
              />
            </Tooltip>
          </Space>
        ),
      },
    ],
    [t, navigate, confirmDelete, removeProduct],
  );

  return (
    <>
      <PageHeader
        title={t('menu.products')}
        subtitle={t('products.subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/products/new')}>
            {t('products.new')}
          </Button>
        }
      />
      <DataTable<ProductListItem>
        columns={columns}
        list={list}
        searchPlaceholder={t('products.searchPlaceholder')}
        onRowClick={(row) => navigate(`/products/${row.id}`)}
        filters={
          <>
            <Select<ProductStatus>
              allowClear
              placeholder={t('common.status')}
              aria-label={t('common.status')}
              style={{ width: 160 }}
              value={list.filters.status}
              options={PRODUCT_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))}
              onChange={(status?: ProductStatus) => list.setFilters({ status })}
            />
            <Select<ProductCategory>
              allowClear
              placeholder={t('products.category')}
              aria-label={t('products.category')}
              style={{ width: 180 }}
              value={list.filters.category}
              options={PRODUCT_CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) }))}
              onChange={(category?: ProductCategory) => list.setFilters({ category })}
            />
          </>
        }
      />
    </>
  );
}
