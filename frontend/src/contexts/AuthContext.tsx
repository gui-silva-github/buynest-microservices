import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AuthApi } from '@/api/endpoints/auth';
import { sessionStore } from '@/auth/sessionStore';
import type { CurrentUser, LoginRequest, RegisterRequest } from '@/types/auth';

interface AuthContextValue {
  user: CurrentUser | null;
  /** A página acabou de abrir e a sessão ainda está sendo recuperada pelo cookie. */
  isRestoring: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (dto: LoginRequest) => Promise<void>;
  register: (dto: RegisterRequest) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Context como "Mediator": qualquer componente acessa usuário/login/logout sem prop drilling.
 * O token não passa por aqui: quem cuida dele é o sessionStore.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { status, session } = useSyncExternalStore(sessionStore.subscribe, sessionStore.getState);
  const user = session?.user ?? null;
  const userId = user?.id;

  useEffect(() => {
    void sessionStore.restore();
  }, []);

  // saiu, a sessão venceu ou trocou de usuário: não deixa dados de um tenant no cache para o próximo login
  useEffect(() => {
    if (!userId) return;
    return () => queryClient.clear();
  }, [userId, queryClient]);

  const login = useCallback(async (dto: LoginRequest) => sessionStore.start(await AuthApi.login(dto)), []);

  // o cadastro já devolve o token: a pessoa entra direto, sem precisar fazer login em seguida
  const register = useCallback(
    async (dto: RegisterRequest) => sessionStore.start(await AuthApi.register(dto)),
    [],
  );

  const logout = useCallback(() => void sessionStore.logout(), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isRestoring: status === 'restoring',
      isAuthenticated: !!user,
      isAdmin: user?.role === 'Admin',
      login,
      register,
      logout,
    }),
    [user, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook do próprio contexto
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return context;
}
