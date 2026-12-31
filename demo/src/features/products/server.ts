import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { camelize } from '@/lib/http/case';
import { fromDatabase, notFound } from '@/lib/http/errors';
import { toLikePattern, toPagedResult, toRange } from '@/lib/http/paging';
import { rpc, type PageData } from '@/lib/http/rpc';
import type { changeStatusSchema, createProductSchema, productQuerySchema, updateProductSchema } from './schemas';
import type { Product, ProductListItem, StatusHistoryEntry } from './types';

const PRODUCT_COLUMNS =
  'id, sku, name, description, price, category, is_featured, status, status_reason, version, created_at, updated_at';

export async function listProducts(db: SupabaseClient, query: z.output<typeof productQuerySchema>) {
  const data = await rpc<PageData>(db, 'list_products', {
    p_search: toLikePattern(query.search),
    p_status: query.status ?? null,
    p_category: query.category ?? null,
    ...toRange(query),
  });
  return toPagedResult<ProductListItem>(data, query);
}

export async function getProduct(db: SupabaseClient, id: string): Promise<Product> {
  const { data, error } = await db.from('products').select(PRODUCT_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw fromDatabase(error);
  if (!data) throw notFound('Produto não encontrado.');
  return camelize(data) as Product;
}

export async function getProductHistory(db: SupabaseClient, id: string): Promise<StatusHistoryEntry[]> {
  await getProduct(db, id);
  const { data, error } = await db
    .from('product_status_history')
    .select('id, from_status, to_status, reason, changed_by, changed_at')
    .eq('product_id', id)
    .order('changed_at', { ascending: false })
    .order('id', { ascending: false });
  if (error) throw fromDatabase(error);
  return camelize(data) as StatusHistoryEntry[];
}

export const createProduct = (db: SupabaseClient, dto: z.output<typeof createProductSchema>) =>
  rpc<string>(db, 'create_product', {
    p_sku: dto.sku,
    p_name: dto.name,
    p_description: dto.description,
    p_price: dto.price,
    p_category: dto.category,
    p_is_featured: dto.isFeatured,
  });

export const updateProduct = (db: SupabaseClient, id: string, dto: z.output<typeof updateProductSchema>) =>
  rpc(db, 'update_product', {
    p_id: id,
    p_name: dto.name,
    p_description: dto.description,
    p_price: dto.price,
    p_category: dto.category,
    p_is_featured: dto.isFeatured,
    p_version: dto.version,
  });

export const changeProductStatus = (db: SupabaseClient, id: string, dto: z.output<typeof changeStatusSchema>) =>
  rpc(db, 'change_product_status', { p_id: id, p_status: dto.status, p_reason: dto.reason });

export const deleteProduct = (db: SupabaseClient, id: string) => rpc(db, 'delete_product', { p_id: id });
