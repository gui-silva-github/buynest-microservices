import 'server-only';
import { z } from 'zod';

const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const LIVE_KEY = /^(sk|rk|pk)_live_/;

const schema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
    SUPABASE_SECRET_KEY: z.string().min(1),
    APP_URL: optional.pipe(z.url().optional()),
    PAYMENT_PROVIDER: optional.pipe(z.enum(['Fake', 'Stripe']).default('Fake')),
    CRON_SECRET: optional,
    STRIPE_SECRET_KEY: optional,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optional,
    STRIPE_WEBHOOK_SECRET: optional,
    STRIPE_PIX_ENABLED: optional.transform((value) => value === 'true'),
  })
  .superRefine((env, ctx) => {
    const fail = (key: string, message: string) => ctx.addIssue({ code: 'custom', path: [key], message });
    const secret = env.STRIPE_SECRET_KEY;
    const publishable = env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

    // vale também no modo Fake: uma chave de produção não deve nem estar neste ambiente
    if (secret && LIVE_KEY.test(secret)) fail('STRIPE_SECRET_KEY', 'chave de produção recusada; use sk_test_');
    if (publishable && LIVE_KEY.test(publishable))
      fail('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'chave de produção recusada; use pk_test_');

    if (env.PAYMENT_PROVIDER !== 'Stripe') return;
    if (!secret || !/^(sk|rk)_test_/.test(secret))
      fail('STRIPE_SECRET_KEY', 'obrigatória com PAYMENT_PROVIDER=Stripe e deve começar com sk_test_ ou rk_test_');
    if (!publishable || !publishable.startsWith('pk_test_'))
      fail('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'obrigatória com PAYMENT_PROVIDER=Stripe e deve começar com pk_test_');
    if (env.STRIPE_WEBHOOK_SECRET && !env.STRIPE_WEBHOOK_SECRET.startsWith('whsec_'))
      fail('STRIPE_WEBHOOK_SECRET', 'deve começar com whsec_');
  });

export type Env = z.output<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (result.success) return result.data;
  // só o nome da variável e o motivo: o valor nunca vai para o log
  const problems = result.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Configuração inválida:\n${problems.join('\n')}`);
}

let cached: Env | undefined;

export const env = (): Env => (cached ??= parseEnv(process.env));
