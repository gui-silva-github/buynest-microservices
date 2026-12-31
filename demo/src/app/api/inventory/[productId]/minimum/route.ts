import { minimumSchema } from '@/features/inventory/schemas';
import { setMinimum } from '@/features/inventory/server';
import { adminRoute, noContent, readBody, readId } from '@/lib/http/route';

export const PUT = adminRoute<{ productId: string }>(async ({ request, params, db }) => {
  const { minimumQuantity } = await readBody(request, minimumSchema);
  await setMinimum(db, readId(params.productId), minimumQuantity);
  return noContent();
});
