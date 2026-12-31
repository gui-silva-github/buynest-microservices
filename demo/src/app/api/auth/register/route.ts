import { registerSchema } from '@/features/auth/schemas';
import { registerTenant } from '@/features/auth/server';
import { clientIp, enforceRateLimit } from '@/lib/http/rate-limit';
import { created, publicRoute, readBody } from '@/lib/http/route';

export const POST = publicRoute(async ({ request }) => {
  const dto = await readBody(request, registerSchema);
  await enforceRateLimit('register', clientIp(request), 10, 3600);
  return created(await registerTenant(dto));
});
