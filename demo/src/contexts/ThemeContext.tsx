'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { savePreference } from '@/lib/cookies';
import { THEME_COOKIE, type ThemeMode } from '@/theme/mode';

interface ThemeModeValue {
  isDark: boolean;
  toggle: () => void;
}

const ThemeModeContext = createContext<ThemeModeValue | null>(null);

/** Tema claro ou escuro. O atributo data-theme no <html> troca as variáveis do globals.css. */
export function ThemeModeProvider({ initialMode, children }: { initialMode: ThemeMode; children: ReactNode }) {
  const [mode, setMode] = useState(initialMode);

  const toggle = useCallback(() => {
    const next = mode === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    savePreference(THEME_COOKIE, next);
    setMode(next);
  }, [mode]);

  const value = useMemo(() => ({ isDark: mode === 'dark', toggle }), [mode, toggle]);

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error('useThemeMode deve ser usado dentro de <ThemeModeProvider>');
  return context;
}
