import type { FormikHelpers } from 'formik';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfirmDelete } from '@/components/modals/useConfirmDelete';
import { applyApiErrorsToForm } from '@/hooks/useFormApiErrors';
import type { ChangeStatusDto } from '@/types/catalog';
import { toDto, type ProductFormValues } from '../../utils/productForm';
import type { usePageData } from './usePageData';
import type { usePageState } from './usePageState';

type States = ReturnType<typeof usePageState>;
type Api = ReturnType<typeof usePageData>;

/** Handlers dos detalhes do produto: edição, modais, exclusão e navegação. */
export function usePageActions(
  { id, setEditing, setStatusOpen, setHistoryOpen }: States,
  { product, update, changeStatus, remove }: Api,
) {
  const navigate = useNavigate();
  const confirmDelete = useConfirmDelete();
  const productName = product.data?.name ?? '';
  const { mutateAsync: updateProduct } = update;
  const { mutate: changeProductStatus } = changeStatus;
  const { mutateAsync: removeProduct } = remove;

  const startEditing = useCallback(() => setEditing(true), [setEditing]);

  const cancelEditing = useCallback(
    (resetForm: () => void) => {
      resetForm();
      setEditing(false);
    },
    [setEditing],
  );

  const openStatus = useCallback(() => setStatusOpen(true), [setStatusOpen]);
  const closeStatus = useCallback(() => setStatusOpen(false), [setStatusOpen]);
  const openHistory = useCallback(() => setHistoryOpen(true), [setHistoryOpen]);
  const closeHistory = useCallback(() => setHistoryOpen(false), [setHistoryOpen]);

  const goToInventory = useCallback(() => navigate(`/inventory/${id}`), [navigate, id]);

  const handleDelete = useCallback(
    () => confirmDelete(productName, () => removeProduct()),
    [confirmDelete, productName, removeProduct],
  );

  const handleSubmit = useCallback(
    (values: ProductFormValues, helpers: FormikHelpers<ProductFormValues>) => {
      // o SKU não é editável → fica fora do PUT
      const { sku: _sku, ...dto } = toDto(values);
      return updateProduct(dto).catch((error) => applyApiErrorsToForm(error, helpers));
    },
    [updateProduct],
  );

  const handleChangeStatus = useCallback(
    (dto: ChangeStatusDto) => changeProductStatus(dto),
    [changeProductStatus],
  );

  return {
    startEditing,
    cancelEditing,
    openStatus,
    closeStatus,
    openHistory,
    closeHistory,
    goToInventory,
    handleDelete,
    handleSubmit,
    handleChangeStatus,
  };
}
