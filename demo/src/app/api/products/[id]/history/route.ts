import { getProductHistory } from '@/features/products/server';
import { readId, userRoute } from '@/lib/http/route';

export const GET = userRoute<{ id: string }>(async ({ params, db }) =>
  Response.json(await getProductHistory(db, readId(params.id))),
);
