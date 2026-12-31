import { changeStatusSchema } from '@/features/products/schemas';
import { changeProductStatus } from '@/features/products/server';
import { adminRoute, noContent, readBody, readId } from '@/lib/http/route';

export const PATCH = adminRoute<{ id: string }>(async ({ request, params, db }) => {
  await changeProductStatus(db, readId(params.id), await readBody(request, changeStatusSchema));
  return noContent();
});
