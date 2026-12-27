import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/** Mesma chave lida pelo script do index.html, que aplica o tema antes do React. */
const STORAGE_KEY = 'buynest.theme';

interface ThemeModeValue {
  isDark: boolean;
  toggle: () => void;
}

const ThemeModeContext = createContext<ThemeModeValue | null>(null);

/** Tema claro ou escuro. O atributo data-theme no <html> troca as variáveis do index.css. */
export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  const toggle = useCallback(() => {
    const mode = isDark ? 'light' : 'dark';
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* sem persistência */
    }
    setIsDark(!isDark);
  }, [isDark]);

  const value = useMemo(() => ({ isDark, toggle }), [isDark, toggle]);

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components -- hook do próprio contexto
export function useThemeMode() {
  const context = useContext(ThemeModeContext);
  if (!context) throw new Error('useThemeMode deve ser usado dentro de <ThemeModeProvider>');
  return context;
}
