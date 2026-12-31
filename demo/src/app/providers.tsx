'use client';

import { AntdRegistry } from '@ant-design/nextjs-registry';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import ptBR from 'antd/locale/pt_BR';
import { useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ThemeModeProvider, useThemeMode } from '@/contexts/ThemeContext';
import { createI18n, LANGUAGE_COOKIE, type Language } from '@/i18n';
import { savePreference } from '@/lib/cookies';
import { ApiError } from '@/lib/http/client';
import { darkTheme, lightTheme } from '@/theme';
import type { ThemeMode } from '@/theme/mode';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // erro 4xx não adianta repetir; 5xx/rede tenta de novo até 2x
        retry: (failureCount, error) =>
          !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 2,
      },
    },
  });

interface ProvidersProps {
  language: Language;
  themeMode: ThemeMode;
  children: ReactNode;
}

export function Providers({ language, themeMode, children }: ProvidersProps) {
  const [i18n] = useState(() => createI18n(language));
  const [queryClient] = useState(createQueryClient);

  useEffect(() => {
    const save = (next: string) => {
      savePreference(LANGUAGE_COOKIE, next);
      document.documentElement.lang = next;
    };
    i18n.on('languageChanged', save);
    return () => i18n.off('languageChanged', save);
  }, [i18n]);

  return (
    // layer: o CSS do antd fica em @layer antd e o globals.css sempre prevalece, em qualquer ordem de carregamento
    <AntdRegistry layer>
      <I18nextProvider i18n={i18n}>
        <QueryClientProvider client={queryClient}>
          <ThemeModeProvider initialMode={themeMode}>
            <AntDesign>{children}</AntDesign>
          </ThemeModeProvider>
        </QueryClientProvider>
      </I18nextProvider>
    </AntdRegistry>
  );
}

function AntDesign({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const { isDark } = useThemeMode();
  return (
    <ConfigProvider theme={isDark ? darkTheme : lightTheme} locale={i18n.resolvedLanguage === 'en-US' ? enUS : ptBR}>
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  );
}
