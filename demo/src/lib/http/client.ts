import { isEmpty } from '@/lib/isEmpty';
import type { ApiErrorBody } from './types';

/** Erro normalizado de qualquer chamada HTTP: sempre no mesmo formato para a tela. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors?: Record<string, string[]>;
  readonly traceId?: string;

  constructor(status: number, body: Partial<ApiErrorBody>) {
    super(body.message ?? '');
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code ?? 'internal_error';
    this.errors = body.errors;
    this.traceId = body.traceId;
  }

  /** Os erros têm campo definido: o formulário mostra embaixo de cada um. */
  get hasFieldErrors() {
    return !!this.errors;
  }
}

export const toQueryString = (params?: Record<string, unknown>) => {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (!isEmpty(value)) query.append(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : '';
};

const PUBLIC_PATHS = new Set(['/login', '/register']);

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function request<T>(method: Method, url: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, { code: 'network_error' });
  }

  if (!response.ok) {
    const error = new ApiError(response.status, (await response.json().catch(() => ({}))) as Partial<ApiErrorBody>);
    // sessão vencida ou usuário desativado: volta ao login guardando onde estava
    if (error.status === 401 && !PUBLIC_PATHS.has(window.location.pathname)) {
      const from = window.location.pathname + window.location.search;
      window.location.replace(`/login?from=${encodeURIComponent(from)}`);
    }
    throw error;
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const http = {
  get: <T>(url: string, params?: Record<string, unknown>) => request<T>('GET', `${url}${toQueryString(params)}`),
  post: <T>(url: string, body?: unknown, headers?: Record<string, string>) => request<T>('POST', url, body, headers),
  put: <T = void>(url: string, body?: unknown) => request<T>('PUT', url, body),
  patch: <T = void>(url: string, body?: unknown) => request<T>('PATCH', url, body),
  delete: <T = void>(url: string) => request<T>('DELETE', url),
};
