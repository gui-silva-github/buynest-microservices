import type { AuthResponse } from '@/types/auth';

const authResponse = (token: string, expiresInMs = 900_000): AuthResponse => ({
  accessToken: token,
  expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
  user: { id: '1', name: 'Ana', email: 'a@b.com', role: 'Admin', tenantId: 't', tenantName: 'Loja' },
});
const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const unauthorized = () => new Response(null, { status: 401 });

/** O módulo guarda estado: cada teste carrega uma cópia nova. */
const load = async () => {
  vi.resetModules();
  const { sessionStore } = await import('./sessionStore');
  const { http } = await import('@/api/httpClient');
  return { sessionStore, http, fetchMock: vi.spyOn(globalThis, 'fetch') };
};

const authorizationOf = (call: unknown[]) =>
  ((call[1] as RequestInit).headers as Record<string, string>).Authorization;

describe('sessionStore', () => {
  afterEach(() => vi.restoreAllMocks());

  it('recupera a sessão pelo cookie e não guarda o token no localStorage', async () => {
    const { sessionStore, fetchMock } = await load();
    fetchMock.mockResolvedValue(ok(authResponse('novo')));

    expect(sessionStore.getState().status).toBe('restoring');
    await sessionStore.restore();

    expect(sessionStore.getState().session?.token).toBe('novo');
    expect(JSON.stringify({ ...localStorage })).not.toContain('novo');
  });

  it('sem cookie válido, termina sem sessão', async () => {
    const { sessionStore, fetchMock } = await load();
    fetchMock.mockResolvedValue(unauthorized());

    await sessionStore.restore();

    expect(sessionStore.getState()).toEqual({ status: 'ready', session: null });
  });

  it('token vencido: renova uma vez só e repete as chamadas', async () => {
    const { sessionStore, http, fetchMock } = await load();
    sessionStore.start(authResponse('velho'));
    fetchMock.mockImplementation((url, init) => {
      if (String(url).endsWith('/refresh')) return Promise.resolve(ok(authResponse('novo')));
      return Promise.resolve(authorizationOf([url, init]) === 'Bearer novo' ? ok({ done: true }) : unauthorized());
    });

    const results = await Promise.all([http.get('/api/a'), http.get('/api/b')]);

    expect(results).toEqual([{ done: true }, { done: true }]);
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/refresh'))).toHaveLength(1);
  });

  it('refresh recusado encerra a sessão', async () => {
    const { sessionStore, http, fetchMock } = await load();
    sessionStore.start(authResponse('velho'));
    fetchMock.mockImplementation(() => Promise.resolve(unauthorized()));

    await expect(http.get('/api/a')).rejects.toMatchObject({ status: 401 });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('servidor fora durante a renovação não desloga a pessoa', async () => {
    const { sessionStore, http, fetchMock } = await load();
    sessionStore.start(authResponse('velho'));
    fetchMock.mockImplementation((url) =>
      String(url).endsWith('/refresh') ? Promise.reject(new TypeError('rede')) : Promise.resolve(unauthorized()),
    );

    await expect(http.get('/api/a')).rejects.toMatchObject({ status: 0 });
    expect(sessionStore.getState().session?.token).toBe('velho');
  });

  it('entrega um token novo ao SignalR quando o atual está para vencer', async () => {
    const { sessionStore, fetchMock } = await load();
    sessionStore.start(authResponse('velho', 5_000));
    fetchMock.mockResolvedValue(ok(authResponse('novo')));

    expect(await sessionStore.getFreshToken()).toBe('novo');
  });
});
