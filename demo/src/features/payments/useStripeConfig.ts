import { useMemo } from 'react';
import { PaymentsApi, paymentKeys } from '@/features/payments/api';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { getStripe } from '@/lib/stripe-browser';

/** Busca a configuração do checkout e, se houver chave publicável, carrega o Stripe.js com ela. */
export function useStripeConfig() {
  const config = useApiQuery({
    queryKey: paymentKeys.config,
    fetcher: PaymentsApi.config,
    staleTime: Infinity, // não muda durante a sessão
  });

  const stripePromise = useMemo(
    () => (config.data?.publishableKey ? getStripe(config.data.publishableKey) : null),
    [config.data],
  );

  return { config: config.data, isLoading: config.isLoading, error: config.error, stripePromise };
}