import { ApiError, configureHttpClient, http, toQueryString } from './httpClient';

describe('httpClient', () => {
  afterEach(() => vi.restoreAllMocks());

  it('monta query string ignorando valores vazios', () => {
    expect(toQueryString({ pageIndex: 1, pageSize: 10, search: '', status: undefined })).toBe(
      '?pageIndex=1&pageSize=10',
    );
  });

  it('envia o token e normaliza o erro de validação do backend', async () => {
    configureHttpClient({
      getToken: () => 'token-123',
      renewSession: () => Promise.resolve(false),
      onUnauthorized: () => undefined,
    });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ code: 'validation_error', message: 'Inválido', errors: { price: ['> 0'] } }),
        {
          status: 400,
        },
      ),
    );

    const error = await http.post('/api/products', { price: 0 }).catch((e: unknown) => e);

    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ Authorization: 'Bearer token-123' });
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).isValidation).toBe(true);
    expect((error as ApiError).errors?.price).toEqual(['> 0']);
  });

  it('chama o handler de 401 quando a sessão não pode ser renovada', async () => {
    const onUnauthorized = vi.fn();
    configureHttpClient({ getToken: () => 'expired', renewSession: () => Promise.resolve(false), onUnauthorized });
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 401 }));

    await expect(http.get('/api/products')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});