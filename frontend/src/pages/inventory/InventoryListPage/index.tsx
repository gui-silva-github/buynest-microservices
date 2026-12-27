import { Segmented } from 'antd';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '@/components/layout/PageHeader';
import { DataTable } from '@/components/table/DataTable';
import type { StockItem } from '@/types/inventory';
import { usePageData } from './hooks/usePageData';
import { usePageActions, type StockFilter } from './hooks/usePageActions';
import { usePageView } from './hooks/usePageView';

export default function InventoryListPage() {
  const { t } = useTranslation();

  const api = usePageData();
  const { handleRowClick, handleFilterChange } = usePageActions(api);
  const { columns, filterOptions, filterValue } = usePageView(api);

  const { list } = api;

  return (
    <>
      <PageHeader title={t('menu.inventory')} subtitle={t('inventory.subtitle')} />
      <DataTable<StockItem>
        columns={columns}
        items={list.items}
        totalCount={list.totalCount}
        params={list.params}
        loading={list.isFetching}
        onPageChange={list.onPageChange}
        onSearch={list.setSearch}
        onRowClick={handleRowClick}
        filters={
          <Segmented<StockFilter>
            className="bn-filter-segmented"
            value={filterValue}
            onChange={handleFilterChange}
            options={filterOptions}
          />
        }
      />
    </>
  );
}
