import { SearchOutlined } from '@ant-design/icons';
import { Card, Flex, Input, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { ListParams } from '@/types/api';

interface DataTableProps<T> {
  columns: ColumnsType<T>;
  items: T[];
  totalCount: number;
  params: ListParams;
  loading?: boolean;
  rowKey?: keyof T & string;
  onPageChange: (page: number, pageSize: number) => void;
  /** Se informado, mostra a busca (GetSearch) com debounce. */
  onSearch?: (term: string) => void;
  searchPlaceholder?: string;
  /** Filtros extras (Dropdown, Checkbox...) ao lado da busca. */
  filters?: ReactNode;
  onRowClick?: (row: T) => void;
}

/** Tabela paginada no servidor (pageIndex/pageSize), reutilizada em todas as listagens. */
export function DataTable<T extends object>({
  columns,
  items,
  totalCount,
  params,
  loading,
  rowKey = 'id' as keyof T & string,
  onPageChange,
  onSearch,
  searchPlaceholder,
  filters,
  onRowClick,
}: DataTableProps<T>) {
  const { t } = useTranslation();
  const [term, setTerm] = useState('');
  const debouncedTerm = useDebouncedValue(term);

  useEffect(() => {
    onSearch?.(debouncedTerm);
  }, [debouncedTerm, onSearch]);

  return (
    <Card styles={{ body: { padding: 0 } }}>
      {(onSearch || filters) && (
        <Flex gap={12} wrap align="center" className="bn-table-toolbar">
          {onSearch && (
            <Input
              allowClear
              className="bn-search"
              prefix={<SearchOutlined />}
              placeholder={searchPlaceholder ?? t('table.search')}
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              aria-label={searchPlaceholder ?? t('table.search')}
            />
          )}
          {filters}
        </Flex>
      )}
      <Table<T>
        className={onRowClick ? 'bn-table-clickable' : undefined}
        rowKey={rowKey}
        columns={columns}
        dataSource={items}
        loading={loading}
        onRow={(row) => ({ onClick: () => onRowClick?.(row) })}
        pagination={{
          current: params.pageIndex,
          pageSize: params.pageSize,
          total: totalCount,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50],
          showTotal: (total) => t('table.total', { count: total }),
          onChange: onPageChange,
        }}
        scroll={{ x: 'max-content' }}
      />
    </Card>
  );
}