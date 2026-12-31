import { createHash, timingSafeEqual } from 'node:crypto';
import { reconcilePayments } from '@/features/payments/server';
import { env } from '@/lib/env';
import { unauthorized } from '@/lib/http/errors';
import { publicRoute } from '@/lib/http/route';

export const maxDuration = 60;

const digest = (value: string) => createHash('sha256').update(value).digest();

export const GET = publicRoute(async ({ request }) => {
  const secret = env().CRON_SECRET;
  const received = request.headers.get('authorization') ?? '';
  if (!secret || !timingSafeEqual(digest(received), digest(`Bearer ${secret}`))) throw unauthorized();
  return Response.json(await reconcilePayments());
});
