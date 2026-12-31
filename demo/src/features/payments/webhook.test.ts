// @vitest-environment node
import Stripe from 'stripe';

const mocks = vi.hoisted(() => ({
  processed: new Set<string>(),
  findPayment: vi.fn(),
  applyResult: vi.fn(),
}));
vi.mock('./server', () => ({ findPayment: mocks.findPayment, applyResult: mocks.applyResult }));
vi.mock('@/lib/supabase/admin', () => ({
  supabaseAdmin: () => ({
    from: () => ({
      select: () => ({
        eq: (_: string, id: string) => ({
          maybeSingle: async () => ({ data: mocks.processed.has(id) ? { event_id: id } : null, error: null }),
        }),
      }),
      insert: async ({ event_id }: { event_id: string }) => {
        mocks.processed.add(event_id);
        return { error: null };
      },
    }),
  }),
}));

import { handleStripeWebhook } from './webhook';

const SECRET = 'whsec_teste';
const payment = { id: 'p1', orderId: 'o1' };
const eventBody = (extra = {}) =>
  JSON.stringify({
    id: 'evt_1',
    object: 'event',
    type: 'payment_intent.succeeded',
    livemode: false,
    data: { object: { id: 'pi_1', status: 'succeeded', metadata: { order_id: 'o1' } } },
    ...extra,
  });
const send = (payload: string, signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET })) =>
  handleStripeWebhook(payload, signature, SECRET);

describe('webhook do Stripe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.processed.clear();
    mocks.findPayment.mockResolvedValue(payment);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('assinatura inválida ou ausente: 400 sem tocar no banco', async () => {
    expect((await send(eventBody(), 't=1,v1=00')).status).toBe(400);
    expect((await handleStripeWebhook(eventBody(), null, SECRET)).status).toBe(400);
    expect(mocks.findPayment).not.toHaveBeenCalled();
  });

  it('evento de produção é recusado', async () => {
    expect((await send(eventBody({ livemode: true }))).status).toBe(400);
    expect(mocks.applyResult).not.toHaveBeenCalled();
  });

  it('evento repetido é aplicado uma vez só', async () => {
    expect((await send(eventBody())).status).toBe(200);
    expect((await send(eventBody())).status).toBe(200);
    expect(mocks.applyResult).toHaveBeenCalledTimes(1);
    expect(mocks.applyResult).toHaveBeenCalledWith(payment, { status: 'Approved', reference: 'pi_1' });
  });

  it('se aplicar falhar, o evento não fica marcado e o reenvio funciona', async () => {
    mocks.applyResult.mockRejectedValueOnce(new Error('banco fora'));
    await expect(send(eventBody())).rejects.toThrow('banco fora');
    expect((await send(eventBody())).status).toBe(200);
    expect(mocks.applyResult).toHaveBeenCalledTimes(2);
  });

  it('acha pelo pedido do metadata; desconhecido responde 404 para o Stripe reenviar', async () => {
    mocks.findPayment.mockResolvedValueOnce(null).mockResolvedValueOnce(payment);
    expect((await send(eventBody())).status).toBe(200);
    mocks.findPayment.mockResolvedValue(null);
    expect((await send(eventBody({ id: 'evt_2' }))).status).toBe(404);
  });
});
