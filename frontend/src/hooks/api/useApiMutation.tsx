import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/api/httpClient';

interface MutateOptions<TVars, TResult> {
  mutationFn: (variables: TVars) => Promise<TResult>;
  /** Queries que ficam desatualizadas após a mutação (Invalidate Queries). */
  invalidateKeys?: QueryKey[];
  successMessage?: string;
  onSuccess?: (result: TResult, variables: TVars) => void;
  /** true (padrão): erro 400 com "errors" é exibido no próprio formulário, sem modal. */
  formHandlesValidation?: boolean;
}

/**
 * POST / PUT / PATCH / DELETE. Centraliza: invalidação de cache, mensagem de sucesso e
 * tratamento de erro (schema do backend → modal de erro).
 */
export function useApiMutation<TVars = void, TResult = void>({
  mutationFn,
  invalidateKeys = [],
  successMessage,
  onSuccess,
  formHandlesValidation = true,
}: MutateOptions<TVars, TResult>) {
  const queryClient = useQueryClient();
  const { message, modal } = App.useApp();
  const { t } = useTranslation();

  return useMutation<TResult, ApiError, TVars>({
    mutationFn,
    onSuccess: async (result, variables) => {
      await Promise.all(invalidateKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (successMessage) message.success(successMessage);
      onSuccess?.(result, variables);
    },
    onError: (error) => {
      if (formHandlesValidation && error instanceof ApiError && error.isValidation) return;
      modal.error({
        title: t('errors.title'),
        content: (
          <>
            <p>{error.message}</p>
            {error instanceof ApiError && error.traceId && (
              <small style={{ opacity: 0.6 }}>
                {t('errors.trace')}: {error.traceId}
              </small>
            )}
          </>
        ),
      });
    },
  });
}