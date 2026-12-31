import { createProductSchema, productQuerySchema } from '@/features/products/schemas';
import { createProduct, listProducts } from '@/features/products/server';
import { adminRoute, created, readBody, readQuery, userRoute } from '@/lib/http/route';

export const GET = userRoute(async ({ request, db }) =>
  Response.json(await listProducts(db, readQuery(request, productQuerySchema))),
);

export const POST = adminRoute(async ({ request, db }) =>
  created(await createProduct(db, await readBody(request, createProductSchema))),
);
