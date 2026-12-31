// @vitest-environment node
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), refund: vi.fn() }));
vi.mock('@/lib/supabase/admin', () => ({ supabaseAdmin: () => ({}) }));
vi.mock('@/lib/http/rpc', () => ({ rpc: mocks.rpc, rpcWithRetry: mocks.rpc }));
vi.mock('@/lib/payments', () => ({ gatewayFor: () => ({ refund: mocks.refund }) }));

import { applyResult } from './server';

const payment = { orderId: 'o1', provider: 'Stripe', providerReference: 'pi_1' } as const;

describe('applyResult', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('dinheiro que entrou depois da recusa é estornado', async () => {
    mocks.rpc.mockResolvedValue('Rejected');
    expect(await applyResult(payment, { status: 'Approved' })).toBe('Rejected');
    expect(mocks.refund).toHaveBeenCalledWith('pi_1');
  });

  it.each([
    ['Approved', 'Approved'],
    ['Rejected', 'Rejected'],
    ['Approved', 'Rejected'],
  ])('decisão %s e resultado %s não estornam', async (decision, status) => {
    mocks.rpc.mockResolvedValue(decision);
    await applyResult(payment, { status: status as 'Approved' | 'Rejected' });
    expect(mocks.refund).not.toHaveBeenCalled();
  });
});
