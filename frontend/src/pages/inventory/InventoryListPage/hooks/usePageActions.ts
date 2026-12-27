import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { StockItem } from '@/types/inventory';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

export type StockFilter = 'all' | 'below';

/** Handlers da listagem de estoque. */
export function usePageActions({ list }: Api) {
  const navigate = useNavigate();
  const { setFilters } = list;

  const handleRowClick = useCallback((row: StockItem) => navigate(`/inventory/${row.productId}`), [navigate]);

  // undefined (e não false) para o parâmetro sair da query string
  const handleFilterChange = useCallback(
    (value: StockFilter) => setFilters({ belowMinimum: value === 'below' || undefined }),
    [setFilters],
  );

  return { handleRowClick, handleFilterChange };
}
