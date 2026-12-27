import { Select } from 'antd';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { Payment, PaymentStatus } from '@/types/payments';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { usePageView } from './hooks/usePageView';

export default function PaymentListPage() {
  const { t } = useTranslation();

  const api = usePageData();
  const { handleRowClick, handleStatusChange } = usePageActions(api);
  const { columns, statusOptions } = usePageView();

  const { list } = api;

  return (
    <>
      <PageHeader title={t('menu.payments')} subtitle={t('payments.subtitle')} />
      <DataTable<Payment>
        columns={columns}
        items={list.items}
        totalCount={list.totalCount}
        params={list.params}
        loading={list.isFetching}
        onPageChange={list.onPageChange}
        onRowClick={handleRowClick}
        filters={
          <Select<PaymentStatus>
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
