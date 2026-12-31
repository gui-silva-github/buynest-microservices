import { createI18n } from '@/i18n';

const i18n = createI18n('pt-BR');

describe('singular e plural', () => {
  it.each([
    ['pt-BR', 0, '0 registros', 'Pedidos pendentes'],
    ['pt-BR', 1, '1 registro', 'Pedido pendente'],
    ['pt-BR', 2, '2 registros', 'Pedidos pendentes'],
    ['pt-BR', 1_000_000, '1000000 registros', 'Pedidos pendentes'], // o português tem uma forma própria para milhões
    ['en-US', 0, '0 records', 'Pending orders'],
    ['en-US', 1, '1 record', 'Pending order'],
    ['en-US', 2, '2 records', 'Pending orders'],
  ])('%s com %i', (lng, count, total, orders) => {
    const t = i18n.getFixedT(lng);
    expect(t('table.total', { count })).toBe(total);
    expect(t('dashboard.pendingOrders', { count })).toBe(orders);
  });
});
