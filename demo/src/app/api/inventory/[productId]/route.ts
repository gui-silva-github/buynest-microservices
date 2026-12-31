import { getStockItem } from '@/features/inventory/server';
import { readId, userRoute } from '@/lib/http/route';

export const GET = userRoute<{ productId: string }>(async ({ params, db }) =>
  Response.json(await getStockItem(db, readId(params.productId))),
);
