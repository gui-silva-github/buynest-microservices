import { orderQuerySchema, placeOrderSchema } from '@/features/orders/schemas';
import { listOrders, placeOrder } from '@/features/orders/server';
import { enforceRateLimit } from '@/lib/http/rate-limit';
import { created, readBody, readQuery, userRoute } from '@/lib/http/route';

/** Folga para as 3 tentativas no provedor. */
export const maxDuration = 60;

export const GET = userRoute(async ({ request, db }) =>
  Response.json(await listOrders(db, readQuery(request, orderQuerySchema))),
);

export const POST = userRoute(async ({ request, user }) => {
  const dto = await readBody(request, placeOrderSchema);
  await enforceRateLimit('order', user.id, 30, 60);
  // 201 também com pagamento recusado: a tela do pedido mostra o motivo
  return created(await placeOrder(user.id, dto, request.headers.get('idempotency-key')));
});
