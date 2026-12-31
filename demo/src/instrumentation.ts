/** Roda uma vez quando o servidor sobe: configuração inválida ou chave live do Stripe derruba antes da 1ª requisição. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { env } = await import('@/lib/env');
  env();
}
