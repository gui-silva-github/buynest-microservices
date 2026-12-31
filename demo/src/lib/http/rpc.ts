import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { fromDatabase } from './errors';

/** Chama uma função do banco e traduz os erros de regra (P0001) para HttpError. */
export async function rpc<T = void>(db: SupabaseClient, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw fromDatabase(error);
  return data as T;
}

/** Deadlock (40P01) e falha de serialização (40001) desfazem tudo: repetir uma vez é seguro. */
export async function rpcWithRetry<T>(db: SupabaseClient, name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (!error) return data as T;
  if (error.code !== '40P01' && error.code !== '40001') throw fromDatabase(error);
  return rpc<T>(db, name, args);
}

export type PageData = { total: number; items: unknown[] };
