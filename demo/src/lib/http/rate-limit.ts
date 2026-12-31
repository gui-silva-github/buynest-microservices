import 'server-only';
import { createHash } from 'node:crypto';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { fromDatabase, tooManyRequests } from './errors';

/** Na Vercel, x-forwarded-for é reescrito pela plataforma: o cliente não consegue forjar. */
export const clientIp = (request: Request) =>
  request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

export async function enforceRateLimit(scope: string, subject: string, limit: number, windowSeconds: number) {
  const key = `${scope}:${createHash('sha256').update(subject).digest('hex')}`;
  const { data, error } = await supabaseAdmin().rpc('hit_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw fromDatabase(error);
  if (!data) throw tooManyRequests();
}
