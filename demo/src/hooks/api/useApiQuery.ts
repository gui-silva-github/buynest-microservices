import { useQuery, type QueryKey, type UseQueryOptions } from '@tanstack/react-query';
import type { ApiError } from '@/lib/http/client';

interface QueryOptions<T> {
  queryKey: QueryKey;
  fetcher: () => Promise<T>;
  enabled?: boolean;
  staleTime?: number;
  /** Polling opcional (ms) - usado com moderação; prefira eventos em tempo real. */
  refetchInterval?: UseQueryOptions<T, ApiError>['refetchInterval'];
}

/**
 * GET de UM recurso (Details / GetBy). Encapsula o React Query para as telas não
 * dependerem diretamente da biblioteca (padrão Facade).
 */
export function useApiQuery<T>({
  queryKey,
  fetcher,
  enabled = true,
  staleTime,
  refetchInterval,
}: QueryOptions<T>) {
  return useQuery<T, ApiError>({ queryKey, queryFn: fetcher, enabled, staleTime, refetchInterval });
}