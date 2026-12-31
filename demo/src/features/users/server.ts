import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { toLikePattern, toPagedResult, toRange, type pagingSchema } from '@/lib/http/paging';
import { rpc, type PageData } from '@/lib/http/rpc';
import type { User } from './types';

export async function listUsers(db: SupabaseClient, query: z.output<typeof pagingSchema>) {
  const data = await rpc<PageData>(db, 'list_users', { p_search: toLikePattern(query.search), ...toRange(query) });
  return toPagedResult<User>(data, query);
}
