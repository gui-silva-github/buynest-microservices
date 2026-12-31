import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { env } from '@/lib/env';

/** Secret key: IGNORA a RLS. Só para as funções que o usuário não pode chamar e para o Auth Admin. */
export const supabaseAdmin = () =>
  createClient(env().NEXT_PUBLIC_SUPABASE_URL, env().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
