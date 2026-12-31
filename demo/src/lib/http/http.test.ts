// @vitest-environment node
import { fromDatabase, HttpError, toErrorResponse } from './errors';
import { pagingSchema, toLikePattern, toPagedResult } from './paging';
import { assertSameOrigin } from './route';

const bodyOf = async (error: unknown) => {
  const response = toErrorResponse(error);
  return { status: response.status, body: await response.json() };
};

describe('erros do banco', () => {
  it('app.fail vira o status, o code e a mensagem informados', async () => {
    const error = fromDatabase({ code: 'P0001', message: 'SKU em uso.', details: 'sku_in_use', hint: '409' });
    const { status, body } = await bodyOf(error);
    expect(status).toBe(409);
    expect(body).toMatchObject({ code: 'sku_in_use', message: 'SKU em uso.' });
    expect(body.traceId).toBeTruthy();
  });

  it('qualquer outro erro vira 500 genérico, com o detalhe só no log', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { status, body } = await bodyOf(fromDatabase({ code: '42P01', message: 'relation "x" does not exist' }));
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('relation');
    expect(log).toHaveBeenCalledWith(expect.stringContaining(body.traceId), expect.any(Error));
    log.mockRestore();
  });

  it('valor que o banco recusa vira 400', () => {
    expect(fromDatabase({ code: '23514', message: 'check' })).toMatchObject({ status: 400 });
  });
});

describe('paginação', () => {
  it('usa os padrões e limita o tamanho da página', () => {
    expect(pagingSchema.parse({})).toMatchObject({ pageIndex: 1, pageSize: 10 });
    expect(pagingSchema.safeParse({ pageSize: '101' }).success).toBe(false);
    expect(pagingSchema.safeParse({ pageIndex: '0' }).success).toBe(false);
  });

  it('procura %, _ e \\ como texto', () => {
    expect(toLikePattern('100%_a\\b')).toBe('%100\\%\\_a\\\\b%');
    expect(toLikePattern('')).toBeNull();
  });

  it('calcula as páginas e converte os nomes', () => {
    const page = toPagedResult({ total: 21, items: [{ is_featured: true }] }, { pageIndex: 2, pageSize: 10 });
    expect(page).toEqual({
      items: [{ isFeatured: true }],
      pageIndex: 2,
      pageSize: 10,
      totalCount: 21,
      totalPages: 3,
      hasNextPage: true,
    });
  });
});

describe('assertSameOrigin', () => {
  const request = (method: string, headers: Record<string, string>) =>
    ({ method, headers: new Headers({ host: 'loja.example', ...headers }) }) as Request;

  it('aceita a própria origem, a APP_URL, leitura e chamada sem Origin', () => {
    expect(() => assertSameOrigin(request('POST', { origin: 'https://loja.example' }), undefined)).not.toThrow();
    expect(() => assertSameOrigin(request('POST', { origin: 'https://app.example' }), 'https://app.example')).not.toThrow();
    expect(() => assertSameOrigin(request('GET', { origin: 'https://outra.example' }), undefined)).not.toThrow();
    expect(() => assertSameOrigin(request('POST', {}), undefined)).not.toThrow();
  });

  it.each(['https://outra.example', 'null'])('recusa a origem %s', (origin) => {
    expect(() => assertSameOrigin(request('POST', { origin }), undefined)).toThrow(HttpError);
  });
});
