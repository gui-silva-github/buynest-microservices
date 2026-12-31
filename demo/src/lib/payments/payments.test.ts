// @vitest-environment node
import Stripe from 'stripe';
import { fakeGateway, TEST_CARDS } from './fake';
import { ProviderUnavailableError, withRetry, type ChargeRequest } from './gateway';
import { createStripeGateway, mapIntent } from './stripe';

const request: ChargeRequest = {
  orderId: 'o1',
  tenantId: 't1',
  amount: 10.5,
  method: 'CreditCard',
  token: 'pm_card_visa',
  createdAt: '2026-01-01T00:00:00Z',
};
const intent = (status: string, extra = {}) =>
  ({ id: 'pi_1', status, metadata: { order_id: 'o1' }, last_payment_error: null, ...extra }) as unknown as Stripe.PaymentIntent;

describe('provedor simulado', () => {
  it.each(TEST_CARDS)('$token: $outcome', async ({ token, outcome }) => {
    const result = await fakeGateway.charge({ ...request, token });
    expect(result.status).toBe(outcome === 'approved' ? 'Approved' : 'Rejected');
  });

  it('recusa acima de R$ 5.000,00 e cartão desconhecido', async () => {
    expect((await fakeGateway.charge({ ...request, amount: 5000 })).status).toBe('Approved');
    expect((await fakeGateway.charge({ ...request, amount: 5000.01 })).status).toBe('Rejected');
    expect((await fakeGateway.charge({ ...request, token: 'pm_outro' })).status).toBe('Rejected');
  });

  it('Pix fica pendente, com um código que não é pagável', async () => {
    const { status, reference } = await fakeGateway.charge({ ...request, method: 'Pix' });
    expect(status).toBe('Pending');
    const instructions = await fakeGateway.getInstructions(reference!, request.createdAt);
    expect(instructions?.pix).toMatchObject({
      copyPaste: 'PIX-SIMULADO-BUYNEST-NAO-PAGAR-o1',
      expiresAt: '2026-01-01T00:30:00.000Z',
    });
  });
});

describe('Stripe', () => {
  const api = () => {
    const paymentIntents = { create: vi.fn(), list: vi.fn(), retrieve: vi.fn(), cancel: vi.fn() };
    const refunds = { create: vi.fn() };
    return { paymentIntents, refunds, gateway: createStripeGateway({ paymentIntents, refunds } as unknown as Stripe) };
  };
  const { StripeCardError, StripeConnectionError, StripeIdempotencyError } = Stripe.errors;
  const raw = (extra = {}) => ({ message: 'x', type: 'card_error', ...extra }) as never;

  it.each([
    ['succeeded', 'Approved'],
    ['canceled', 'Rejected'],
    ['requires_payment_method', 'Rejected'],
    ['requires_action', 'Pending'],
    ['processing', 'Pending'],
  ])('%s vira %s', (status, expected) => {
    expect(mapIntent(intent(status)).status).toBe(expected);
  });

  it('cobra em centavos, com chave de idempotência do pedido e só o cartão', async () => {
    const { paymentIntents, gateway } = api();
    paymentIntents.create.mockResolvedValue(intent('succeeded'));
    expect(await gateway.charge(request)).toEqual({ status: 'Approved', reference: 'pi_1' });
    const [params, options] = paymentIntents.create.mock.calls[0];
    expect(params).toMatchObject({
      amount: 1050,
      currency: 'brl',
      confirm: true,
      allowed_payment_method_types: ['card'],
      payment_method: 'pm_card_visa',
    });
    expect(params).not.toHaveProperty('payment_method_types'); // a API atual responde 400
    expect(options).toEqual({ idempotencyKey: 'charge-order-o1' });
  });

  it('cartão recusado traduz o motivo', async () => {
    const { paymentIntents, gateway } = api();
    paymentIntents.create.mockRejectedValue(new StripeCardError(raw({ decline_code: 'insufficient_funds' })));
    expect(await gateway.charge(request)).toMatchObject({ status: 'Rejected', reason: 'Saldo insuficiente.' });
  });

  it('chave do Stripe inválida recusa o pedido em vez de prender a reserva', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { paymentIntents, gateway } = api();
    paymentIntents.create.mockRejectedValue(new Stripe.errors.StripeAuthenticationError(raw()));
    expect(await gateway.charge(request)).toMatchObject({ status: 'Rejected', reason: expect.stringContaining('indisponível') });
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('chave já usada com outro cartão: vale a cobrança que existe; sem nenhuma, segue pendente', async () => {
    const { paymentIntents, gateway } = api();
    paymentIntents.create.mockRejectedValue(new StripeIdempotencyError(raw()));
    paymentIntents.list.mockResolvedValueOnce({ data: [intent('succeeded')] }).mockResolvedValueOnce({ data: [] });
    expect((await gateway.charge(request)).status).toBe('Approved');
    expect((await gateway.charge(request)).status).toBe('Pending');
  });

  it('queda de rede é transitória; cancelar algo já pago devolve aprovado', async () => {
    const { paymentIntents, gateway } = api();
    paymentIntents.create.mockRejectedValue(new StripeConnectionError(raw()));
    await expect(gateway.charge(request)).rejects.toThrow(ProviderUnavailableError);
    paymentIntents.cancel.mockRejectedValue(new Stripe.errors.StripeInvalidRequestError(raw()));
    paymentIntents.retrieve.mockResolvedValue(intent('succeeded'));
    expect((await gateway.cancel('pi_1', 'prazo')).status).toBe('Approved');
  });
});

describe('withRetry', () => {
  it('tenta 3 vezes a falha transitória e nenhuma vez a mais as outras', async () => {
    const down = vi.fn().mockRejectedValue(new ProviderUnavailableError());
    await expect(withRetry(down, [0, 0])).rejects.toThrow(ProviderUnavailableError);
    expect(down).toHaveBeenCalledTimes(3);
    const bug = vi.fn().mockRejectedValue(new Error('bug'));
    await expect(withRetry(bug, [0, 0])).rejects.toThrow('bug');
    expect(bug).toHaveBeenCalledTimes(1);
  });
});
