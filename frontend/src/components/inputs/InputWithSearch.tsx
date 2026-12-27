import { Select, Spin } from 'antd';
import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

export interface SearchOption<T> {
  value: string;
  label: string;
  data: T;
}

export interface SearchPage<T> {
  options: SearchOption<T>[];
  hasMore: boolean;
}

interface InputWithSearchProps<T> {
  /** Busca no servidor (GetSearch) a cada termo digitado - com debounce. Páginas a partir de 1. */
  fetchOptions: (term: string, page: number) => Promise<SearchPage<T>>;
  onSelectOption: (option: SearchOption<T>) => void;
  placeholder?: string;
  disabled?: boolean;
  minChars?: number;
}

interface Results<T> extends SearchPage<T> {
  key: string;
  page: number;
}

/** Distância do fim da lista (px) em que a próxima página começa a carregar. */
const LOAD_MORE_THRESHOLD = 48;

/** Autocomplete assíncrono: digita → espera 400ms → busca na API → mostra opções; rolar até o fim traz mais. */
export function InputWithSearch<T>({
  fetchOptions,
  onSelectOption,
  placeholder,
  disabled,
  minChars = 0,
}: InputWithSearchProps<T>) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<Results<T>>({ key: '', page: 0, options: [], hasMore: false });
  // termo cuja próxima página está carregando; o ref segura os vários eventos de uma mesma rolagem
  const [loadingMoreKey, setLoadingMoreKey] = useState<string | null>(null);
  const pendingRef = useRef<string | null>(null);
  const debouncedTerm = useDebouncedValue(term);
  const { options } = results;
  // carregando = os resultados na tela ainda não são os do termo atual
  const loading = debouncedTerm.length >= minChars && results.key !== `:${debouncedTerm}`;

  useEffect(() => {
    if (debouncedTerm.length < minChars) return;
    let cancelled = false; // evita "race condition": resposta antiga sobrescrevendo a nova
    fetchOptions(debouncedTerm, 1)
      .catch(() => ({ options: [], hasMore: false }))
      .then((found) => !cancelled && setResults({ key: `:${debouncedTerm}`, page: 1, ...found }));
    return () => {
      cancelled = true;
    };
  }, [debouncedTerm, fetchOptions, minChars]);

  const loadMore = async () => {
    const { key, page, hasMore } = results;
    const request = `${key}#${page + 1}`;
    if (!hasMore || loading || pendingRef.current === request) return;

    pendingRef.current = request;
    setLoadingMoreKey(key);
    try {
      const next = await fetchOptions(debouncedTerm, page + 1);
      setResults((current) => {
        if (current.key !== key) return current; // o termo mudou no meio do caminho
        // um item criado enquanto a lista está aberta empurra os outros: a página seguinte pode repetir algum
        const known = new Set(current.options.map((o) => o.value));
        const added = next.options.filter((o) => !known.has(o.value));
        return { key, page: page + 1, options: [...current.options, ...added], hasMore: next.hasMore };
      });
    } catch {
      /* mantém o que já carregou; rolar de novo tenta outra vez */
    } finally {
      if (pendingRef.current === request) {
        pendingRef.current = null;
        setLoadingMoreKey(null);
      }
    }
  };

  const handleScroll = ({ currentTarget: list }: UIEvent<HTMLDivElement>) => {
    if (list.scrollTop + list.clientHeight >= list.scrollHeight - LOAD_MORE_THRESHOLD) void loadMore();
  };

  return (
    <Select
      showSearch
      allowClear
      className="bn-search-select"
      style={{ width: '100%' }}
      placeholder={placeholder}
      disabled={disabled}
      filterOption={false}
      onSearch={setTerm}
      onPopupScroll={handleScroll}
      notFoundContent={loading ? <Spin size="small" /> : undefined}
      options={[
        ...options.map((o) => ({ value: o.value, label: o.label as ReactNode })),
        ...(loadingMoreKey === results.key
          ? [{ value: '__loading', label: <Spin size="small" />, disabled: true }]
          : []),
      ]}
      // onSelect, e não onChange: escolher o mesmo item de novo também conta
      onSelect={(value: string) => {
        const option = options.find((o) => o.value === value);
        if (option) onSelectOption(option);
      }}
    />
  );
}