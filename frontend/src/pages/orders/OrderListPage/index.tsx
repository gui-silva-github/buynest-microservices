import { PlusOutlined } from '@ant-design/icons';
import { Button, Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { OrderListItem, OrderStatus } from '@/types/orders';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { usePageView } from './hooks/usePageView';

export default function OrderListPage() {
  const { t } = useTranslation();

  const api = usePageData();
  const { handleNew, handleRowClick, handleStatusChange } = usePageActions(api);
  const { columns, statusOptions } = usePageView();

  const { list } = api;

  return (
    <>
      <PageHeader
        title={t('menu.orders')}
        subtitle={t('orders.subtitle')}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleNew}>
            {t('orders.new')}
          </Button>
        }
      />
      <DataTable<OrderListItem>
        columns={columns}
        items={list.items}
        totalCount={list.totalCount}
        params={list.params}
        loading={list.isFetching}
        onPageChange={list.onPageChange}
        onSearch={list.setSearch}
        onRowClick={handleRowClick}
        filters={
          <Select<OrderStatus>
            allowClear
            placeholder="Status"
            style={{ width: 160 }}
            value={list.filters.status}
            options={statusOptions}
            onChange={handleStatusChange}
          />
        }
      />
    </>
  );
}
