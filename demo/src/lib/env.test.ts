import { parseEnv } from './env';

const base = {
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'publishable',
  SUPABASE_SECRET_KEY: 'secret',
};
// montadas em partes: os verificadores de segredo não confundem com chaves de verdade
const key = (kind: string, mode: string) => `${kind}_${mode}_exemplo`;
const stripe = {
  ...base,
  PAYMENT_PROVIDER: 'Stripe',
  STRIPE_SECRET_KEY: key('sk', 'test'),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: key('pk', 'test'),
};

describe('parseEnv', () => {
  it('usa o provedor simulado por padrão e trata vazio como ausente', () => {
    const env = parseEnv({ ...base, PAYMENT_PROVIDER: '', STRIPE_SECRET_KEY: '', APP_URL: '' });
    expect(env).toMatchObject({ PAYMENT_PROVIDER: 'Fake', STRIPE_SECRET_KEY: undefined, STRIPE_PIX_ENABLED: false });
  });

  it('aceita o Stripe em modo teste', () => {
    expect(parseEnv(stripe).PAYMENT_PROVIDER).toBe('Stripe');
    expect(parseEnv({ ...stripe, STRIPE_SECRET_KEY: key('rk', 'test') }).STRIPE_SECRET_KEY).toBe(key('rk', 'test'));
  });

  it.each(['Fake', 'Stripe'])('recusa chave de produção no modo %s, sem mostrar o valor', (PAYMENT_PROVIDER) => {
    for (const kind of ['sk', 'rk']) {
      const secret = key(kind, 'live');
      const start = () => parseEnv({ ...stripe, PAYMENT_PROVIDER, STRIPE_SECRET_KEY: secret });
      expect(start).toThrow(/STRIPE_SECRET_KEY: chave de produção recusada/);
      expect(start).not.toThrow(secret);
    }
    expect(() =>
      parseEnv({ ...stripe, PAYMENT_PROVIDER, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: key('pk', 'live') }),
    ).toThrow(/NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY/);
  });

  it('com Stripe, exige as chaves', () => {
    expect(() => parseEnv({ ...base, PAYMENT_PROVIDER: 'Stripe' })).toThrow(/STRIPE_SECRET_KEY/);
  });
});
