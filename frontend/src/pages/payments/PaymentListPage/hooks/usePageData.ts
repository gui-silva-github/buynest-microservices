import { PaymentsApi, paymentKeys } from '@/api/endpoints/payments';
import { useApiList } from '@/hooks/api/useApiList';
import type { Payment, PaymentStatus } from '@/types/payments';

/** Chamadas à API da listagem de pagamentos: GET paginado com filtro de status. */
export function usePageData() {
  const list = useApiList<Payment, { status?: PaymentStatus }>({
    queryKey: paymentKeys.list,
    fetcher: PaymentsApi.list,
  });

  return { list };
}
