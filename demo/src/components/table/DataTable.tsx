import { SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Input, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ApiList } from '@/hooks/api/useApiList';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useErrorMessage } from '@/hooks/useErrorMessage';

interface DataTableProps<T> {
  columns: ColumnsType<T>;
  /** Resultado do useApiList: itens, página, busca e estado da consulta. */
  list: Pick<
    ApiList<T>,
    'items' | 'totalCount' | 'params' | 'isFetching' | 'error' | 'refetch' | 'onPageChange' | 'setSearch'
  >;
  searchable?: boolean;
  searchPlaceholder?: string;
  filters?: ReactNode;
  onRowClick?: (row: T) => void;
}

/** Tabela paginada no servidor, usada em todas as listagens. */
export function DataTable<T extends { id: string }>({
  columns,
  list,
  searchable = true,
  searchPlaceholder,
  filters,
  onRowClick,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [term, setTerm] = useState('');
  const debouncedTerm = useDebouncedValue(term);
  const { setSearch } = list;

  useEffect(() => setSearch(debouncedTerm), [debouncedTerm, setSearch]);

  return (
    <Card styles={{ body: { padding: 0 } }}>
      {(searchable || filters) && (
        <Flex gap={12} wrap align="center" className="bn-table-toolbar">
          {searchable && (
            <Input
              allowClear
              className="bn-search"
              prefix={<SearchOutlined />}
              placeholder={searchPlaceholder ?? t('table.search')}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              aria-label={searchPlaceholder ?? t('table.search')}
              maxLength={200}
            />
          )}
          {filters}
        </Flex>
      )}
      {list.error && (
        <Alert
          banner
          type="error"
          showIcon
          title={errorMessage(list.error)}
          action={<Button onClick={() => void list.refetch()}>{t('actions.retry')}</Button>}
        />
      )}
      <Table<T>
        className={onRowClick ? 'bn-table-clickable' : undefined}
        rowKey="id"
        columns={columns}
        dataSource={list.items}
        loading={list.isFetching}
        onRow={
          onRowClick &&
          ((row) => ({
            onClick: () => onRowClick(row),
            // a linha é o único caminho para o detalhe em algumas telas: precisa funcionar pelo teclado
            tabIndex: 0,
            onKeyDown: (event) => {
              if (event.key === 'Enter' && event.target === event.currentTarget) onRowClick(row);
            },
          }))
        }
        pagination={{
          current: list.params.pageIndex,
          pageSize: list.params.pageSize,
          total: list.totalCount,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50],
          showTotal: (total) => t('table.total', { count: total }),
          onChange: list.onPageChange,
        }}
        scroll={{ x: 'max-content' }}
      />
    </Card>
  );
}
