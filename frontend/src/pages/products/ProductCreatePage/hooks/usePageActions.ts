import type { FormikHelpers } from 'formik';
import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import { toDto, type ProductFormValues } from '../../utils/productForm';
import type { usePageData } from './usePageData';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;
type Api = ReturnType<typeof usePageData>;

/** Handlers do cadastro de produto (submit, cancelar e redirect pós-criação). */
export function usePageActions({ createdId }: States, { create }: Api) {
  const navigate = useNavigate();
  const { mutateAsync: createProduct } = create;

  // Redirect in Create: depois de salvar vai para os Detalhes.
  // (no efeito, após o guard já ter sido desligado no render anterior)
  useEffect(() => {
    if (createdId) navigate(`/products/${createdId}`, { replace: true });
  }, [createdId, navigate]);

  const handleSubmit = useCallback(
    (values: ProductFormValues, helpers: FormikHelpers<ProductFormValues>) =>
      createProduct(toDto(values)).catch((error) => applyApiErrorsToForm(error, helpers)),
    [createProduct],
  );

  const handleCancel = useCallback(() => navigate('/products'), [navigate]);

  return { handleSubmit, handleCancel };
}
