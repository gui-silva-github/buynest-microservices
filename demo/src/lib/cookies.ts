const ONE_YEAR_SECONDS = 31_536_000;

/** Preferências visuais: ficam em cookie para o servidor já renderizar com o tema e o idioma certos. */
export function savePreference(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
}
