import type { FormikHelpers } from 'formik';
import { useCallback } from 'react';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import type { CreateUserDto } from '@/types/users';
import type { usePageData } from './usePageData';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;
type Api = ReturnType<typeof usePageData>;

/** Handlers da tela de usuários: modal e submit do novo usuário. */
export function usePageActions({ setCreateOpen }: States, { create }: Api) {
  const { mutateAsync: createUser } = create;

  const openCreate = useCallback(() => setCreateOpen(true), [setCreateOpen]);

  const cancelCreate = useCallback(
    (resetForm: () => void) => {
      resetForm();
      setCreateOpen(false);
    },
    [setCreateOpen],
  );

  const handleSubmit = useCallback(
    (values: CreateUserDto, helpers: FormikHelpers<CreateUserDto>) =>
      createUser({ ...values, name: values.name.trim(), email: values.email.trim() })
        .then(() => helpers.resetForm())
        .catch((error) => applyApiErrorsToForm(error, helpers)),
    [createUser],
  );

  return { openCreate, cancelCreate, handleSubmit };
}
