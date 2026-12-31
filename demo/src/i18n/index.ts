import { createInstance, type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import enUS from './locales/en-US.json';
import ptBR from './locales/pt-BR.json';

export const LANGUAGES = ['pt-BR', 'en-US'] as const;
export type Language = (typeof LANGUAGES)[number];
export const LANGUAGE_COOKIE = 'buynest.lang';

export const toLanguage = (value: string | undefined): Language =>
  LANGUAGES.find((language) => language === value) ?? 'pt-BR';

/** Uma instância por árvore React: no servidor, uma global misturaria o idioma de pessoas diferentes. */
export function createI18n(language: Language): I18n {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    resources: { 'pt-BR': { translation: ptBR }, 'en-US': { translation: enUS } },
    lng: language,
    fallbackLng: 'pt-BR',
    interpolation: { escapeValue: false },
    initAsync: false, // os textos já estão no bundle: a primeira renderização sai traduzida
    react: { useSuspense: false },
  });
  return instance;
}
