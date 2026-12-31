import { getOrderPayment } from '@/features/payments/server';
import { readId, userRoute } from '@/lib/http/route';

export const GET = userRoute<{ orderId: string }>(async ({ params, db }) =>
  Response.json(await getOrderPayment(db, readId(params.orderId))),
);
