import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { z } from 'zod';
import { fromDatabase, HttpError } from '@/lib/http/errors';
import { rpc } from '@/lib/http/rpc';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer } from '@/lib/supabase/server';
import type { createUserSchema, registerSchema } from './schemas';
import type { CurrentUser } from './types';

interface ProfileRow {
  id: string;
  name: string;
  email: string;
  role: CurrentUser['role'];
  tenant_id: string;
  tenants: { name: string };
}

/**
 * Sessão validada (getClaims confere a assinatura do token) + perfil lido do banco a cada operação.
 * Desativado: a RLS não devolve o perfil, então user = null mesmo com um token ainda válido.
 */
export async function getSessionProfile() {
  const db = await supabaseServer();
  const { data: session } = await db.auth.getClaims();
  const userId = session?.claims.sub;
  if (!userId) return { user: null, db };

  const { data, error } = await db
    .from('profiles')
    .select('id, name, email, role, tenant_id, tenants(name)')
    .eq('id', userId)
    .maybeSingle<ProfileRow>();
  if (error) throw fromDatabase(error);
  if (!data) return { user: null, db };

  const user: CurrentUser = {
    id: data.id,
    name: data.name,
    email: data.email,
    role: data.role,
    tenantId: data.tenant_id,
    tenantName: data.tenants.name,
  };
  return { user, db };
}

/** Para páginas e layouts: o cache vale só durante a renderização da requisição atual. */
export const getCurrentUser = cache(async () => (await getSessionProfile()).user);

/** Páginas só de administrador: o operador volta ao painel. */
export async function requireAdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'Admin') redirect('/');
}

const emailInUse = () => {
  const message = 'Este e-mail já está em uso.';
  return new HttpError(409, 'email_in_use', message, { email: [message] });
};

/** Cria no Auth e depois no banco. Se a segunda parte falhar, desfaz a primeira: não sobra login sem empresa. */
async function createAccount(email: string, password: string, saveProfile: (userId: string) => Promise<unknown>) {
  const { auth } = supabaseAdmin();
  // email_confirm: true não prova que o e-mail é da pessoa (limitação registrada no README)
  const { data, error } = await auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (error.code === 'email_exists' || error.code === 'user_already_exists') throw emailInUse();
    if (error.code === 'weak_password')
      throw new HttpError(400, 'validation_error', 'Confira os dados informados.', { password: ['Escolha uma senha mais forte.'] });
    throw error;
  }

  try {
    await saveProfile(data.user.id);
    return data.user.id;
  } catch (failure) {
    const { error: undoError } = await auth.admin.deleteUser(data.user.id);
    if (undoError) console.error('[auth] usuário sem perfil não pôde ser removido', data.user.id, undoError.message);
    throw failure;
  }
}

export const registerTenant = ({ companyName, name, email, password }: z.output<typeof registerSchema>) =>
  createAccount(email, password, (userId) =>
    rpc(supabaseAdmin(), 'register_tenant', {
      p_user_id: userId,
      p_company: companyName,
      p_name: name,
      p_email: email,
    }),
  );

/** tenantId vem do perfil de quem está criando, nunca do navegador. */
export const createMember = (tenantId: string, { name, email, password, role }: z.output<typeof createUserSchema>) =>
  createAccount(email, password, (userId) =>
    rpc(supabaseAdmin(), 'create_member', {
      p_user_id: userId,
      p_tenant_id: tenantId,
      p_name: name,
      p_email: email,
      p_role: role,
    }),
  );
