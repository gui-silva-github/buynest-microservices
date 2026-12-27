import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Payment, PaymentStatus } from '@/types/payments';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

/** Handlers da listagem de pagamentos. */
export function usePageActions({ list }: Api) {
  const navigate = useNavigate();
  const { setFilters } = list;

  // o pagamento é exibido dentro dos detalhes do pedido
  const handleRowClick = useCallback((row: Payment) => navigate(`/orders/${row.orderId}`), [navigate]);

  const handleStatusChange = useCallback((status?: PaymentStatus) => setFilters({ status }), [setFilters]);

  return { handleRowClick, handleStatusChange };
}
