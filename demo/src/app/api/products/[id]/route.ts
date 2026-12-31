import { updateProductSchema } from '@/features/products/schemas';
import { deleteProduct, getProduct, updateProduct } from '@/features/products/server';
import { adminRoute, noContent, readBody, readId, userRoute } from '@/lib/http/route';

type Params = { id: string };

export const GET = userRoute<Params>(async ({ params, db }) => Response.json(await getProduct(db, readId(params.id))));

export const PUT = adminRoute<Params>(async ({ request, params, db }) => {
  await updateProduct(db, readId(params.id), await readBody(request, updateProductSchema));
  return noContent();
});

export const DELETE = adminRoute<Params>(async ({ params, db }) => {
  await deleteProduct(db, readId(params.id));
  return noContent();
});
