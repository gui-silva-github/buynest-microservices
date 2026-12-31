import type { TFunction } from 'i18next';
import * as yup from 'yup';
import { type CreateProductDto, type Product, type ProductCategory } from '@/features/products/types';
import { emptyToNull } from '@/lib/isEmpty';
import { SKU_REGEX } from '@/lib/regex';

/** Valores do formulário (o que a tela manipula) - diferente do DTO (o que vai para a API). */
export interface ProductFormValues {
  sku: string;
  name: string;
  description: string;
  price: number | null;
  category: ProductCategory | null;
  isFeatured: boolean;
}

export const emptyProduct: ProductFormValues = {
  sku: '',
  name: '',
  description: '',
  price: null,
  category: null,
  isFeatured: false,
};

export const toFormValues = (p: Product): ProductFormValues => ({
  sku: p.sku,
  name: p.name,
  description: p.description ?? '',
  price: p.price,
  category: p.category,
  isFeatured: p.isFeatured,
});

/** Mapeia o formulário para o DTO esperado pela API ('' → null, etc.). */
export const toDto = (v: ProductFormValues): CreateProductDto => ({
  sku: v.sku.trim(),
  name: v.name.trim(),
  description: emptyToNull(v.description),
  price: v.price ?? 0,
  category: v.category!,
  isFeatured: v.isFeatured,
});

export const productSchema = (t: TFunction) =>
  yup.object({
    sku: yup
      .string()
      .required(t('validation.required'))
      .max(30, t('validation.max', { max: 30 }))
      .matches(SKU_REGEX, t('products.skuInvalid')),
    name: yup
      .string()
      .required(t('validation.required'))
      .max(150, t('validation.max', { max: 150 })),
    description: yup.string().max(1000, t('validation.max', { max: 1000 })),
    price: yup.number().nullable().required(t('validation.required')).moreThan(0, t('products.priceInvalid')),
    category: yup.string().nullable().required(t('validation.required')),
    isFeatured: yup.boolean(),
  });