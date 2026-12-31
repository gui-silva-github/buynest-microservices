export type ThemeMode = 'light' | 'dark';
export const THEME_COOKIE = 'buynest.theme';

export const toThemeMode = (value: string | undefined): ThemeMode => (value === 'dark' ? 'dark' : 'light');
