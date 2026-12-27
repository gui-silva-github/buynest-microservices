import type { MouseEvent } from 'react';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfirmDelete } from '@/components/modals/useConfirmDelete';
import type { ProductCategory, ProductListItem, ProductStatus } from '@/types/catalog';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

/** Handlers da listagem de produtos (navegação, filtros e exclusão). */
export function usePageActions({ list, remove }: Api) {
  const navigate = useNavigate();
  const confirmDelete = useConfirmDelete();
  const { setFilters } = list;
  const { mutateAsync: removeProduct } = remove;

  const handleNew = useCallback(() => navigate('/products/new'), [navigate]);

  const handleView = useCallback((row: ProductListItem) => navigate(`/products/${row.id}`), [navigate]);

  const handleDelete = useCallback(
    (row: ProductListItem) => confirmDelete(row.name, () => removeProduct(row.id)),
    [confirmDelete, removeProduct],
  );

  // o clique nos botões de ação não deve disparar o clique da linha
  const stopRowClick = useCallback((event: MouseEvent) => event.stopPropagation(), []);

  const handleStatusChange = useCallback(
    (status?: ProductStatus) => setFilters({ status }),
    [setFilters],
  );

  const handleCategoryChange = useCallback(
    (category?: ProductCategory) => setFilters({ category }),
    [setFilters],
  );

  return { handleNew, handleView, handleDelete, stopRowClick, handleStatusChange, handleCategoryChange };
}
