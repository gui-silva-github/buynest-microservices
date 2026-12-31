import { z } from 'zod';
import { pagingSchema } from '@/lib/http/paging';

export const paymentQuerySchema = pagingSchema.extend({
  status: z.enum(['Pending', 'Approved', 'Rejected']).optional(),
  method: z.enum(['CreditCard', 'Pix']).optional(),
});
