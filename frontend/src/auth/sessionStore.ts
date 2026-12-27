import { AuthApi } from '@/api/endpoints/auth';
import { ApiError, configureHttpClient } from '@/api/httpClient';
import type { AuthResponse, CurrentUser } from '@/types/auth';

interface Session {
  token: string;
  expiresAt: number;
  user: CurrentUser;
}

export interface SessionState {
  /** restoring: a página abriu e ainda não sabemos se o cookie de sessão vale. */
  status: 'restoring' | 'ready';
  session: Session | null;
}

/** Renova um pouco antes de vencer, para o token não expirar no meio do caminho. */
const EXPIRY_MARGIN_MS = 30_000;

/**
 * Sessão fora do React, para o cliente HTTP e o SignalR lerem o token atual sem depender de render.
 *
 * O token de acesso (curto) vive SÓ na memória; quem mantém o login entre recargas é o refresh token, em um cookie
 * httpOnly que nenhum script da página consegue ler. Nada de sessão vai para o localStorage.
 */
let state: SessionState = { status: 'restoring', session: null };
let renewing: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

const setState = (next: SessionState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

const clear = () => setState({ status: 'ready', session: null });

const start = (response: AuthResponse) =>
  setState({
    status: 'ready',
    session: {
      token: response.accessToken,
      expiresAt: new Date(response.expiresAt).getTime(),
      user: response.user,
    },
  });

/**
 * Troca o cookie por um token novo. Chamadas simultâneas dividem a mesma renovação.
 * false = a sessão acabou; exceção = não deu para saber (rede, servidor fora), e a sessão atual é mantida.
 */
const renew = () => {
  renewing ??= AuthApi.refresh()
    .then((response) => {
      start(response);
      return true;
    })
    .catch((error: unknown) => {
      if (error instanceof ApiError && error.status === 401) return false;
      throw error;
    })
    .finally(() => {
      renewing = null;
    });
  return renewing;
};

export const sessionStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getState: () => state,
  start,

  /** Ao abrir a página: tenta recuperar a sessão pelo cookie. */
  restore: async () => {
    if (state.status === 'ready') return;
    const restored = await renew().catch(() => false);
    if (!restored) clear();
  },

  logout: async () => {
    clear();
    // sem rede o cookie sobrevive até vencer, mas a pessoa já saiu nesta aba
    await AuthApi.logout().catch(() => undefined);
  },

  /** Token válido para o SignalR, que pode reconectar muito depois do último uso. */
  getFreshToken: async () => {
    const { session } = state;
    if (session && session.expiresAt - EXPIRY_MARGIN_MS <= Date.now()) await renew().catch(() => false);
    return state.session?.token ?? '';
  },
};

configureHttpClient({ getToken: () => state.session?.token ?? null, renewSession: renew, onUnauthorized: clear });

// versões antigas guardavam o token aqui
try {
  localStorage.removeItem('buynest.session');
} catch {
  /* localStorage bloqueado: não há o que limpar */
}
