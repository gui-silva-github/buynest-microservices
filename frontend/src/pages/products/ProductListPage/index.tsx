import { PlusOutlined } from '@ant-design/icons';
import { Button, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { ProductCategory, ProductListItem, ProductStatus } from '@/types/catalog';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { usePageView } from './hooks/usePageView';

export default function ProductListPage() {
  const { t } = useTranslation();

  const api = usePageData();
  const actions = usePageActions(api);
  const { columns, statusOptions, categoryOptions } = usePageView(actions);

  const { list } = api;

  return (
    <>
      <PageHeader
        title={t('menu.products')}
        subtitle={t('products.subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={actions.handleNew}>
            {t('products.new')}
          </Button>
        }
      />
      <DataTable<ProductListItem>
        columns={columns}
        items={list.items}
        totalCount={list.totalCount}
        params={list.params}
        loading={list.isFetching}
        onPageChange={list.onPageChange}
        onSearch={list.setSearch}
        searchPlaceholder={t('products.searchPlaceholder')}
        onRowClick={actions.handleView}
        filters={
          <>
            <Select<ProductStatus>
              allowClear
              placeholder="Status"
              style={{ width: 160 }}
              value={list.filters.status}
              options={statusOptions}
              onChange={actions.handleStatusChange}
            />
            <Select<ProductCategory>
              allowClear
              placeholder={t('products.category')}
              style={{ width: 180 }}
              value={list.filters.category}
              options={categoryOptions}
              onChange={actions.handleCategoryChange}
            />
          </>
        }
      />
    </>
  );
}
