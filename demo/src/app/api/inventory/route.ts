import { stockQuerySchema } from '@/features/inventory/schemas';
import { listStock } from '@/features/inventory/server';
import { readQuery, userRoute } from '@/lib/http/route';

export const GET = userRoute(async ({ request, db }) =>
  Response.json(await listStock(db, readQuery(request, stockQuerySchema))),
);
