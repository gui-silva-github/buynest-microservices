import 'server-only';
import { z } from 'zod';
import { camelize } from './case';
import { DEFAULT_PAGE_SIZE, FIRST_PAGE, type PagedResult } from './types';

export const MAX_PAGE_SIZE = 100;

/** Campos comuns a toda listagem; cada recurso estende com os próprios filtros. */
export const pagingSchema = z.object({
  pageIndex: z.coerce.number().int().min(1).max(1_000_000).default(FIRST_PAGE),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  search: z.string().trim().max(200).optional(),
});

/** Termo digitado → padrão de ILIKE que procura o texto literal (%, _ e \ perdem o significado especial). */
export const toLikePattern = (term: string | undefined) =>
  term ? `%${term.replace(/[\\%_]/g, (char) => `\\${char}`)}%` : null;

export const toRange = ({ pageIndex, pageSize }: { pageIndex: number; pageSize: number }) => ({
  p_limit: pageSize,
  p_offset: (pageIndex - 1) * pageSize,
});

export function toPagedResult<T>(
  data: { total: number; items: unknown[] },
  { pageIndex, pageSize }: { pageIndex: number; pageSize: number },
): PagedResult<T> {
  const totalPages = Math.ceil(data.total / pageSize);
  return {
    items: camelize(data.items) as T[],
    pageIndex,
    pageSize,
    totalCount: data.total,
    totalPages,
    hasNextPage: pageIndex < totalPages,
  };
}
