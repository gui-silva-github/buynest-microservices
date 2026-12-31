import { useEffect, useState } from 'react';

/** Atrasa a atualização de um valor (ex.: busca enquanto digita) - evita uma requisição por tecla. */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // cleanup: cancela o timer anterior
  }, [value, delay]);

  return debounced;
}