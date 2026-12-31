import { z } from 'zod';
import { requiredText } from '@/features/auth/schemas';
import { pagingSchema } from '@/lib/http/paging';
import { SKU_REGEX } from '@/lib/regex';
import { PRODUCT_CATEGORIES, PRODUCT_STATUSES } from './types';

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo de ${max} caracteres.`)
    .nullish()
    .transform((value) => value || null);

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const editableFields = {
  name: requiredText(150),
  description: optionalText(1000),
  price: z
    .number('Campo obrigatório.')
    .positive('O preço deve ser maior que zero.')
    .refine(hasAtMostTwoDecimals, 'Use no máximo duas casas decimais.'),
  category: z.enum(PRODUCT_CATEGORIES, 'Categoria inválida.'),
  isFeatured: z.boolean().default(false),
};

export const createProductSchema = z.object({
  sku: requiredText(30).regex(SKU_REGEX, 'Use apenas letras, números e hífen.').toUpperCase(),
  ...editableFields,
});

export const updateProductSchema = z.object({ ...editableFields, version: z.int('Informe a versão do produto.') });

export const changeStatusSchema = z.object({
  status: z.enum(PRODUCT_STATUSES, 'Status inválido.'),
  reason: optionalText(500),
});

export const productQuerySchema = pagingSchema.extend({
  status: z.enum(PRODUCT_STATUSES).optional(),
  category: z.enum(PRODUCT_CATEGORIES).optional(),
});
