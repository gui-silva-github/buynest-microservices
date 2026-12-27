import { createIdempotencyKeys } from './idempotency';

describe('createIdempotencyKeys', () => {
  it('repete a chave para o mesmo conteúdo e troca quando ele muda', () => {
    const keyFor = createIdempotencyKeys();
    const first = keyFor({ items: [1] });

    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(keyFor({ items: [1] })).toBe(first);
    expect(keyFor({ items: [1, 2] })).not.toBe(first);
  });

  it('cada carrinho novo começa com outra chave', () => {
    expect(createIdempotencyKeys()('x')).not.toBe(createIdempotencyKeys()('x'));
  });
});
