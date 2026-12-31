import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Montserrat } from 'next/font/google';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { LANGUAGE_COOKIE, toLanguage } from '@/i18n';
import { THEME_COOKIE, toThemeMode } from '@/theme/mode';
import { Providers } from './providers';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const montserrat = Montserrat({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-montserrat' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: '500', variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'BuyNest',
  icons: { icon: ['/favicon.png', '/icon.png'] },
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: '#0b2a5b', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const store = await cookies();
  const language = toLanguage(store.get(LANGUAGE_COOKIE)?.value);
  const themeMode = toThemeMode(store.get(THEME_COOKIE)?.value);

  return (
    <html
      lang={language}
      data-theme={themeMode}
      className={`${inter.variable} ${montserrat.variable} ${mono.variable}`}
    >
      <body>
        <Providers language={language} themeMode={themeMode}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
