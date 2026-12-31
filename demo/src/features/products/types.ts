export type ProductStatus = 'Active' | 'Inactive' | 'Blocked';
export type ProductCategory = 'Electronics' | 'Fashion' | 'Home' | 'Books' | 'Health' | 'Other';

export const PRODUCT_STATUSES = ['Active', 'Inactive', 'Blocked'] as const satisfies readonly ProductStatus[];
export const PRODUCT_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Home',
  'Books',
  'Health',
  'Other',
] as const satisfies readonly ProductCategory[];

export interface ProductListItem {
  id: string;
  sku: string;
  name: string;
  price: number;
  category: ProductCategory;
  status: ProductStatus;
  isFeatured: boolean;
  createdAt: string;
}

export interface Product extends Omit<ProductListItem, 'createdAt'> {
  description: string | null;
  statusReason: string | null;
  createdAt: string;
  updatedAt: string | null;
  /** Muda a cada gravação: devolvida no PUT, detecta edição simultânea (409). */
  version: number;
}

/** DTO enviado à API. Só as propriedades que a API espera. */
export interface CreateProductDto {
  sku: string;
  name: string;
  description: string | null;
  price: number;
  category: ProductCategory;
  isFeatured: boolean;
}

/** DTO de edição (Put): SKU não muda depois do cadastro. */
export type UpdateProductDto = Omit<CreateProductDto, 'sku'> & { version: number };

export interface ChangeStatusDto {
  status: ProductStatus;
  reason: string | null;
}

export interface StatusHistoryEntry {
  id: string;
  fromStatus: ProductStatus | null;
  toStatus: ProductStatus;
  reason: string | null;
  changedBy: string | null;
  changedAt: string;
}