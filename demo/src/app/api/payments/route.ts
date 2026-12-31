import { paymentQuerySchema } from '@/features/payments/schemas';
import { listPayments } from '@/features/payments/server';
import { readQuery, userRoute } from '@/lib/http/route';

export const GET = userRoute(async ({ request, db }) =>
  Response.json(await listPayments(db, readQuery(request, paymentQuerySchema))),
);
