import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = new Set(['/login', '/register']);

/** Renova a sessão e manda visitante para o login. É conforto de navegação: quem protege é cada handler e o layout. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (items, headers) => {
          items.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const { pathname, search } = request.nextUrl;
  if (data?.claims || PUBLIC_PATHS.has(pathname)) return response;

  const login = new URL('/login', request.url);
  if (pathname !== '/') login.searchParams.set('from', pathname + search);
  const redirect = NextResponse.redirect(login);
  // sessão vencida: leva junto os cookies que o Supabase acabou de limpar
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  // /api fica de fora: cada handler valida a própria sessão e responde 401 em JSON
  matcher: ['/((?!api/|_next/|brand/|favicon.png|icon.png).*)'],
};
