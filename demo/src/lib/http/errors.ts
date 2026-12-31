import 'server-only';
import type { ZodError } from 'zod';
import type { ApiErrorBody } from './types';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly errors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const unauthorized = () => new HttpError(401, 'unauthorized', 'Sessão expirada ou credenciais inválidas.');
export const forbidden = () => new HttpError(403, 'forbidden', 'Você não tem permissão para esta ação.');
export const notFound = (message = 'Registro não encontrado.') => new HttpError(404, 'not_found', message);
export const tooManyRequests = () =>
  new HttpError(429, 'too_many_requests', 'Muitas requisições. Aguarde um instante.');

const VALIDATION_MESSAGE = 'Confira os dados informados.';

export function validationError(error: ZodError) {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) (errors[issue.path.join('.') || 'body'] ??= []).push(issue.message);
  return new HttpError(400, 'validation_error', VALIDATION_MESSAGE, errors);
}

/** Formato dos erros do supabase-js que interessa aqui (PostgrestError). */
export interface DatabaseError {
  code?: string;
  message: string;
  details?: string | null;
  hint?: string | null;
}

/** Valores que os CHECKs e tipos do banco recusaram: o Zod deveria ter barrado antes. */
const INVALID_INPUT = new Set(['22001', '22003', '22007', '22P02', '23502', '23514']);

/** app.fail() → P0001 com DETAIL = code e HINT = status HTTP. O resto é erro nosso: vira 500 genérico. */
export function fromDatabase(error: DatabaseError): Error {
  const status = Number(error.hint);
  if (error.code === 'P0001' && error.details && status >= 400 && status < 500)
    return new HttpError(status, error.details, error.message);
  if (error.code && INVALID_INPUT.has(error.code)) return new HttpError(400, 'validation_error', VALIDATION_MESSAGE);
  return new Error(`banco: ${error.code ?? '?'} ${error.message}`);
}

export function toErrorResponse(error: unknown): Response {
  const traceId = crypto.randomUUID();
  const known = error instanceof HttpError;
  if (!known) console.error(`[api] ${traceId}`, error);

  const body: ApiErrorBody = known
    ? { code: error.code, message: error.message, errors: error.errors, traceId }
    : { code: 'internal_error', message: 'Erro inesperado. Tente novamente em instantes.', traceId };
  return Response.json(body, {
    status: known ? error.status : 500,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
