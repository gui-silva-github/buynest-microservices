import { keepPreviousData, useQuery, type QueryKey } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import type { ApiError } from '@/lib/http/client';
import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type ListParams, type PagedResult } from '@/lib/http/types';

type Filters = Record<string, string | number | boolean | undefined>;

interface ListOptions<T, F extends Filters> {
  queryKey: (params: ListParams) => QueryKey;
  fetcher: (params: ListParams) => Promise<PagedResult<T>>;
  initialFilters?: F;
  pageSize?: number;
  enabled?: boolean;
}

/**
 * Listagem paginada (List / GetAll / GetSearch).
 * Guarda o estado de página (PageIndex 1, PageSize 10), busca e filtros; ao mudar busca/filtro volta para a página 1.
 * keepPreviousData: a tabela não "pisca" vazia ao trocar de página.
 */
export function useApiList<T, F extends Filters = Filters>({
  queryKey,
  fetcher,
  initialFilters,
  pageSize: initialPageSize = DEFAULT_PAGE_SIZE,
  enabled = true,
}: ListOptions<T, F>) {
  const [pageIndex, setPageIndex] = useState(FIRST_PAGE);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [search, setSearchState] = useState('');
  const [filters, setFiltersState] = useState<F>(initialFilters ?? ({} as F));

  const params = useMemo<ListParams>(
    () => ({ pageIndex, pageSize, search: search.trim() || undefined, ...filters }),
    [pageIndex, pageSize, search, filters],
  );

  const query = useQuery<PagedResult<T>, ApiError>({
    queryKey: queryKey(params),
    queryFn: () => fetcher(params),
    placeholderData: keepPreviousData,
    enabled,
  });

  const setSearch = useCallback(
    (value: string) => {
      if (value === search) return;
      setSearchState(value);
      setPageIndex(FIRST_PAGE);
    },
    [search],
  );

  const setFilters = useCallback((partial: Partial<F>) => {
    setFiltersState((prev) => ({ ...prev, ...partial }));
    setPageIndex(FIRST_PAGE);
  }, []);

  const onPageChange = useCallback(
    (page: number, size: number) => {
      setPageIndex(size !== pageSize ? FIRST_PAGE : page);
      setPageSize(size);
    },
    [pageSize],
  );

  return {
    ...query,
    items: query.data?.items ?? [],
    totalCount: query.data?.totalCount ?? 0,
    params,
    search,
    setSearch,
    filters,
    setFilters,
    onPageChange,
  };
}
export type ApiList<T> = ReturnType<typeof useApiList<T>>;
