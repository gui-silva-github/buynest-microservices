/** Destino depois do login: só caminho interno. Qualquer outra coisa ("//site", "/\site", "https:...") vira "/". */
export function safePath(value: string | string[] | undefined): string {
  if (typeof value !== 'string' || !/^\/(?![/\\])/.test(value)) return '/';
  // o navegador ignora tab e quebra de linha em URLs: "/\t/site" viraria "//site"
  if (/[\u0000-\u001f\u007f]/.test(value)) return '/';
  return value;
}
