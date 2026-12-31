import '@testing-library/jest-dom/vitest';
import { setI18n } from 'react-i18next';
import { createI18n } from './i18n';

setI18n(createI18n('pt-BR'));

// o Ant Design usa matchMedia (responsividade) - o jsdom não implementa
if (typeof window !== 'undefined')
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
