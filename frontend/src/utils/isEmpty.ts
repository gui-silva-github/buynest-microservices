/**
 * '', null e undefined (e string só com espaços / array vazio) são tratados como "vazio".
 * Útil para não mandar "" ao backend quando o campo é opcional.
 */
export const isEmpty = (value: unknown): value is '' | null | undefined =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/** Converte '' / espaços em null (o backend espera null para opcionais). */
export const emptyToNull = (value: string | null | undefined): string | null =>
  isEmpty(value) ? null : value!.trim();

/** Remove chaves vazias de um objeto de filtros antes de virar query string. */
export const compact = <T extends Record<string, unknown>>(obj: T): Partial<T> =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => !isEmpty(v))) as Partial<T>;