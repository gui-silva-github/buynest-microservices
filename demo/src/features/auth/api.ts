import { ApiError, http } from '@/lib/http/client';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { CurrentUser, LoginRequest, RegisterRequest } from './types';

const INVALID_LOGIN = new Set(['invalid_credentials', 'user_banned', 'email_not_confirmed']);

/** Direto no Supabase: passando pelo servidor, todos dividiriam o limite de tentativas do IP da Vercel. */
export async function signIn({ email, password }: LoginRequest) {
  const { auth } = supabaseBrowser();
  const { error } = await auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    if (error.code && INVALID_LOGIN.has(error.code)) throw new ApiError(401, { code: 'invalid_login' });
    if (error.status === 429) throw new ApiError(429, { code: 'too_many_requests' });
    throw new ApiError(error.status ?? 0, { code: error.status ? 'internal_error' : 'network_error' });
  }

  try {
    // senha certa, mas usuário desativado: a API não reconhece o perfil
    await http.get<CurrentUser>('/api/auth/me');
  } catch (failure) {
    await auth.signOut({ scope: 'local' });
    throw failure instanceof ApiError && failure.status === 401
      ? new ApiError(401, { code: 'invalid_login' })
      : failure;
  }
}

export async function registerCompany(dto: RegisterRequest) {
  await http.post<{ id: string }>('/api/auth/register', dto);
  await signIn(dto);
}
