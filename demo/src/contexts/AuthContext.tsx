'use client';

import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import type { CurrentUser } from '@/features/auth/types';
import { supabaseBrowser } from '@/lib/supabase/client';

interface AuthContextValue {
  user: CurrentUser;
  isAdmin: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** O usuário vem do layout, no servidor. isAdmin só ajusta a tela: a permissão é conferida na API e no banco. */
export function AuthProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const queryClient = useQueryClient();

  const logout = useCallback(async () => {
    const supabase = supabaseBrowser();
    await supabase.removeAllChannels();
    await supabase.auth.signOut({ scope: 'local' });
    queryClient.clear();
    // recarrega de verdade: nada da empresa anterior sobra na memória
    window.location.replace('/login');
  }, [queryClient]);

  const value = useMemo(() => ({ user, isAdmin: user.role === 'Admin', logout }), [user, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return context;
}
