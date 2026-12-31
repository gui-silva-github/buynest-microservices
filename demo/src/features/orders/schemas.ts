import { z } from 'zod';
import { pagingSchema } from '@/lib/http/paging';
import { ORDER_STATUSES } from './types';

export const placeOrderSchema = z
  .object({
    paymentMethod: z.enum(['CreditCard', 'Pix'], 'Forma de pagamento inválida.'),
    paymentToken: z
      .string()
      .max(100, 'Máximo de 100 caracteres.')
      .regex(/^pm_[A-Za-z0-9_]+$/, 'Cartão inválido.')
      .optional(),
    items: z
      .array(
        z.object({
          productId: z.guid('Produto inválido.'),
          quantity: z
            .int('Informe um número inteiro.')
            .min(1, 'A quantidade deve ficar entre 1 e 999.')
            .max(999, 'A quantidade deve ficar entre 1 e 999.'),
        }),
      )
      .min(1, 'O pedido precisa de pelo menos um item.'),
  })
  .refine((order) => order.paymentMethod !== 'CreditCard' || order.paymentToken, {
    path: ['paymentToken'],
    message: 'Informe o cartão.',
  });

export const orderQuerySchema = pagingSchema.extend({ status: z.enum(ORDER_STATUSES).optional() });
