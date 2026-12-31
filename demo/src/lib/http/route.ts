import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z, type ZodType } from 'zod';
import { getSessionProfile } from '@/features/auth/server';
import type { CurrentUser } from '@/features/auth/types';
import { env } from '@/lib/env';
import { forbidden, HttpError, notFound, toErrorResponse, unauthorized, validationError } from './errors';

type RouteParams = Record<string, string>;

interface PublicContext<P> {
  request: Request;
  params: P;
}

interface UserContext<P> extends PublicContext<P> {
  user: CurrentUser;
  /** Cliente com a sessão do usuário: respeita a RLS. */
  db: SupabaseClient;
}

type NextContext<P> = { params: Promise<P> };
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Pedido de outro site usando o cookie da pessoa (CSRF): o navegador sempre manda Origin nesses métodos. */
export function assertSameOrigin(request: Request, appUrl: string | undefined) {
  if (SAFE_METHODS.has(request.method)) return;
  const origin = request.headers.get('origin');
  if (!origin) return;

  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const parsed = URL.canParse(origin) ? new URL(origin) : null;
  if (parsed && (parsed.host === host || (appUrl && parsed.origin === new URL(appUrl).origin))) return;
  throw new HttpError(403, 'forbidden', 'Origem não permitida.');
}

function withPrivateCache(response: Response) {
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export function publicRoute<P extends RouteParams = RouteParams>(handler: (ctx: PublicContext<P>) => Promise<Response>) {
  return async (request: Request, context: NextContext<P>) => {
    try {
      assertSameOrigin(request, env().APP_URL);
      return withPrivateCache(await handler({ request, params: await context.params }));
    } catch (error) {
      return toErrorResponse(error);
    }
  };
}

function privateRoute<P extends RouteParams>(adminOnly: boolean, handler: (ctx: UserContext<P>) => Promise<Response>) {
  return publicRoute<P>(async ({ request, params }) => {
    const { user, db } = await getSessionProfile();
    if (!user) throw unauthorized();
    if (adminOnly && user.role !== 'Admin') throw forbidden();
    return handler({ request, params, user, db });
  });
}

export const userRoute = <P extends RouteParams = RouteParams>(handler: (ctx: UserContext<P>) => Promise<Response>) =>
  privateRoute<P>(false, handler);

export const adminRoute = <P extends RouteParams = RouteParams>(handler: (ctx: UserContext<P>) => Promise<Response>) =>
  privateRoute<P>(true, handler);

export async function readBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const body: unknown = await request.json().catch(() => undefined);
  const result = schema.safeParse(body);
  if (!result.success) throw validationError(result.error);
  return result.data;
}

export function readQuery<T>(request: Request, schema: ZodType<T>): T {
  const result = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!result.success) throw validationError(result.error);
  return result.data;
}

/** Id de URL malformado é "não existe", e não erro de validação. */
export function readId(value: string): string {
  if (!z.guid().safeParse(value).success) throw notFound();
  return value;
}

export const noContent = () => new Response(null, { status: 204 });
export const created = (id: string) => Response.json({ id }, { status: 201 });
