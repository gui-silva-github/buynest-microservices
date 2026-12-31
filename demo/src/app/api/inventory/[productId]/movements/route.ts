import { movementSchema } from '@/features/inventory/schemas';
import { listMovements, registerMovement } from '@/features/inventory/server';
import { pagingSchema } from '@/lib/http/paging';
import { noContent, readBody, readId, readQuery, userRoute } from '@/lib/http/route';

type Params = { productId: string };

export const GET = userRoute<Params>(async ({ request, params, db }) =>
  Response.json(await listMovements(db, readId(params.productId), readQuery(request, pagingSchema))),
);

export const POST = userRoute<Params>(async ({ request, params, db }) => {
  await registerMovement(db, readId(params.productId), await readBody(request, movementSchema));
  return noContent();
});
