import type { FormikHelpers } from 'formik';
import { ApiError } from '@/api/httpClient';

/**
 * Leva os erros de validação do backend ({ errors: { price: ["..."] } }) para os campos do Formik.
 * Assim a mesma regra validada no servidor aparece embaixo do input certo.
 */
export function applyApiErrorsToForm<T>(error: unknown, helpers: Pick<FormikHelpers<T>, 'setErrors'>) {
  if (!(error instanceof ApiError) || !error.errors) return;
  const fieldErrors = Object.fromEntries(
    Object.entries(error.errors).map(([field, messages]) => [field, messages[0]]),
  );
  helpers.setErrors(fieldErrors as never);
}