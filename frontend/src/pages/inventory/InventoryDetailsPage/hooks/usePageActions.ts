import type { FormikHelpers } from 'formik';
import { useCallback } from 'react';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import type { ManualMovementType } from '@/types/inventory';
import { emptyToNull } from '@/utils/isEmpty';
import type { usePageData } from './usePageData';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;
type Api = ReturnType<typeof usePageData>;

export interface MovementForm {
  type: ManualMovementType;
  quantity: number | null;
  reason: string;
}

export interface MinimumForm {
  minimum: number | null;
}

/** Handlers dos detalhes do estoque: modal de movimentação e quantidade mínima. */
export function usePageActions({ setMovementOpen }: States, { register, setMinimum }: Api) {
  const { mutateAsync: registerMovement } = register;
  const { mutateAsync: saveMinimum } = setMinimum;

  const openMovement = useCallback(() => setMovementOpen(true), [setMovementOpen]);

  const cancelMovement = useCallback(
    (resetForm: () => void) => {
      resetForm();
      setMovementOpen(false);
    },
    [setMovementOpen],
  );

  const handleSubmitMovement = useCallback(
    (values: MovementForm, helpers: FormikHelpers<MovementForm>) =>
      registerMovement({
        type: values.type,
        quantity: values.quantity ?? 0,
        reason: emptyToNull(values.reason),
      })
        .then(() => helpers.resetForm())
        .catch((error) => applyApiErrorsToForm(error, helpers)),
    [registerMovement],
  );

  const handleSubmitMinimum = useCallback(
    (values: MinimumForm) => saveMinimum(values.minimum ?? 0),
    [saveMinimum],
  );

  return { openMovement, cancelMovement, handleSubmitMovement, handleSubmitMinimum };
}
