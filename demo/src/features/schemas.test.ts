import { registerSchema } from '@/features/auth/schemas';
import { placeOrderSchema } from '@/features/orders/schemas';

const productId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const order = { paymentMethod: 'CreditCard', paymentToken: 'pm_card_visa', items: [{ productId, quantity: 1 }] };

describe('placeOrderSchema', () => {
  it('descarta preço, total e empresa enviados pelo navegador', () => {
    const parsed = placeOrderSchema.parse({ ...order, total: 1, tenantId: 'x', items: [{ productId, quantity: 1, price: 1 }] });
    expect(parsed).toEqual(order);
  });

  it.each([
    [{ ...order, items: [] }],
    [{ ...order, items: [{ productId, quantity: 0 }] }],
    [{ ...order, items: [{ productId, quantity: 1000 }] }],
    [{ ...order, items: [{ productId, quantity: 1.5 }] }],
    [{ ...order, paymentToken: undefined }],
    [{ ...order, paymentToken: '4242424242424242' }],
    [{ ...order, paymentMethod: 'Boleto' }],
  ])('recusa %j', (value) => {
    expect(placeOrderSchema.safeParse(value).success).toBe(false);
  });

  it('Pix não precisa de cartão', () => {
    expect(placeOrderSchema.safeParse({ paymentMethod: 'Pix', items: order.items }).success).toBe(true);
  });
});

describe('registerSchema', () => {
  const account = { companyName: ' Loja ', name: 'Ana', email: 'Ana@Example.com', password: 'Senha123' };

  it('limpa espaços e normaliza o e-mail', () => {
    expect(registerSchema.parse(account)).toMatchObject({ companyName: 'Loja', email: 'ana@example.com' });
  });

  it.each(['curta1A', 'semmaiuscula1', 'SemNumero'])('recusa a senha %s', (password) => {
    expect(registerSchema.safeParse({ ...account, password }).success).toBe(false);
  });
});
