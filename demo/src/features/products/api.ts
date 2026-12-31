import { http } from '@/lib/http/client';
import type { ListParams, PagedResult } from '@/lib/http/types';
import type {
  ChangeStatusDto,
  CreateProductDto,
  Product,
  ProductListItem,
  StatusHistoryEntry,
  UpdateProductDto,
} from '@/features/products/types';

/** Uma função por endpoint. */
export const ProductsApi = {
  list: (params: ListParams) => http.get<PagedResult<ProductListItem>>('/api/products', params),
  getById: (id: string) => http.get<Product>(`/api/products/${id}`),
  history: (id: string) => http.get<StatusHistoryEntry[]>(`/api/products/${id}/history`),
  create: (dto: CreateProductDto) => http.post<{ id: string }>('/api/products', dto),
  update: (id: string, dto: UpdateProductDto) => http.put(`/api/products/${id}`, dto),
  changeStatus: (id: string, dto: ChangeStatusDto) => http.patch(`/api/products/${id}/status`, dto),
  remove: (id: string) => http.delete(`/api/products/${id}`),
};

/** Chaves do React Query centralizadas (usadas para cache e invalidateQueries). */
export const productKeys = {
  all: ['products'] as const,
  list: (params: ListParams) => ['products', 'list', params] as const,
  detail: (id: string) => ['products', 'detail', id] as const,
  history: (id: string) => ['products', 'history', id] as const,
};
