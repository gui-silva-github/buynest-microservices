import { getOrder } from '@/features/orders/server';
import { readId, userRoute } from '@/lib/http/route';

export const GET = userRoute<{ id: string }>(async ({ params, db }) =>
  Response.json(await getOrder(db, readId(params.id))),
);
