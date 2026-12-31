import { z } from 'zod';
import { pagingSchema } from '@/lib/http/paging';

/** Maior integer do Postgres. */
const MAX_INTEGER = 2_147_483_647;

const wholeNumber = z
  .int('Informe um número inteiro.')
  .min(0, 'Valor mínimo: 0.')
  .max(MAX_INTEGER, `Valor máximo: ${MAX_INTEGER}.`);

export const movementSchema = z
  .object({
    type: z.enum(['Entry', 'Exit', 'Adjustment'], 'Somente Entrada, Saída ou Ajuste podem ser lançados manualmente.'),
    quantity: wholeNumber,
    reason: z
      .string()
      .trim()
      .max(300, 'Máximo de 300 caracteres.')
      .nullish()
      .transform((value) => value || null),
  })
  // ajuste informa o novo saldo, e zerar é válido
  .refine(({ type, quantity }) => type === 'Adjustment' || quantity > 0, {
    path: ['quantity'],
    message: 'A quantidade deve ser maior que zero.',
  });

export const minimumSchema = z.object({ minimumQuantity: wholeNumber });

export const stockQuerySchema = pagingSchema.extend({
  belowMinimum: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
