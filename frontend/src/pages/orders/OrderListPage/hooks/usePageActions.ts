import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { OrderListItem, OrderStatus } from '@/types/orders';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

/** Handlers da listagem de pedidos. */
export function usePageActions({ list }: Api) {
  const navigate = useNavigate();
  const { setFilters } = list;

  const handleNew = useCallback(() => navigate('/orders/new'), [navigate]);

  const handleRowClick = useCallback((row: OrderListItem) => navigate(`/orders/${row.id}`), [navigate]);

  const handleStatusChange = useCallback((status?: OrderStatus) => setFilters({ status }), [setFilters]);

  return { handleNew, handleRowClick, handleStatusChange };
}
