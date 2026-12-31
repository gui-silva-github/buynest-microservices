type CamelKey<S extends string> = S extends `${infer Head}_${infer Tail}` ? `${Head}${Capitalize<CamelKey<Tail>>}` : S;

export type Camelize<T> = T extends readonly (infer Item)[]
  ? Camelize<Item>[]
  : T extends object
    ? { [K in keyof T as K extends string ? CamelKey<K> : K]: Camelize<T[K]> }
    : T;

const camelKey = (key: string) => key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());

/** Único ponto de conversão do snake_case do banco para o camelCase da API. */
export function camelize<T>(value: T): Camelize<T> {
  if (Array.isArray(value)) return value.map(camelize) as Camelize<T>;
  if (value !== null && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [camelKey(key), camelize(item)]),
    ) as Camelize<T>;
  return value as Camelize<T>;
}
