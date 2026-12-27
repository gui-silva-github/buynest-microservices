import { useTranslation } from 'react-i18next';
import { UsersApi, userKeys } from '@/api/endpoints/users';
import { useApiMutation } from '@/hooks/api/useApiMutation';
import { useApiList } from '@/hooks/api/useApiList';
import type { CreateUserDto, User } from '@/types/users';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;

/** Chamadas à API de usuários da empresa: GET paginado com busca + POST. */
export function usePageData({ setCreateOpen }: States) {
  const { t } = useTranslation();

  const list = useApiList<User>({ queryKey: userKeys.list, fetcher: UsersApi.list });

  const create = useApiMutation<CreateUserDto, { id: string }>({
    mutationFn: UsersApi.create,
    invalidateKeys: [userKeys.all],
    successMessage: t('users.created'),
    onSuccess: () => setCreateOpen(false),
  });

  return { list, create };
}
