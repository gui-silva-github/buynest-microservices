import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { camelize } from '@/lib/http/case';
import { fromDatabase, notFound } from '@/lib/http/errors';
import { toLikePattern, toPagedResult, toRange, type pagingSchema } from '@/lib/http/paging';
import { rpc, type PageData } from '@/lib/http/rpc';
import type { movementSchema, stockQuerySchema } from './schemas';
import type { StockItem, StockMovement } from './types';

const STOCK_COLUMNS =
  'id, product_id, sku, product_name, quantity_on_hand, quantity_reserved, quantity_available, minimum_quantity, is_below_minimum, updated_at';

export async function listStock(db: SupabaseClient, query: z.output<typeof stockQuerySchema>) {
  const data = await rpc<PageData>(db, 'list_stock', {
    p_search: toLikePattern(query.search),
    p_below_minimum: query.belowMinimum ?? null,
    ...toRange(query),
  });
  return toPagedResult<StockItem>(data, query);
}

export async function getStockItem(db: SupabaseClient, productId: string): Promise<StockItem> {
  const { data, error } = await db.from('stock_items').select(STOCK_COLUMNS).eq('product_id', productId).maybeSingle();
  if (error) throw fromDatabase(error);
  if (!data) throw notFound('Item de estoque não encontrado.');
  return camelize(data) as StockItem;
}

export async function listMovements(db: SupabaseClient, productId: string, query: z.output<typeof pagingSchema>) {
  await getStockItem(db, productId);
  const data = await rpc<PageData>(db, 'list_movements', { p_product_id: productId, ...toRange(query) });
  return toPagedResult<StockMovement>(data, query);
}

export const registerMovement = (db: SupabaseClient, productId: string, dto: z.output<typeof movementSchema>) =>
  rpc(db, 'register_movement', {
    p_product_id: productId,
    p_type: dto.type,
    p_quantity: dto.quantity,
    p_reason: dto.reason,
  });

export const setMinimum = (db: SupabaseClient, productId: string, minimum: number) =>
  rpc(db, 'set_minimum_quantity', { p_product_id: productId, p_minimum: minimum });
