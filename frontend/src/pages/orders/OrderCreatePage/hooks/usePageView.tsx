import { DeleteOutlined } from '@ant-design/icons';
import { Button, InputNumber } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import type { PaymentMethod } from '@/types/orders';
import { formatCurrency } from '@/utils/format';
import type { CartHelpers, CartLine, OrderForm } from '../types';

export const INITIAL_ORDER: OrderForm = { paymentMethod: 'CreditCard', lines: [] };

const MAX_QUANTITY = 999;

/** Valores memorizados do novo pedido: schema, opções de pagamento e colunas do carrinho. */
export function usePageView() {
  const { t } = useTranslation();

  const schema = useMemo(
    () =>
      yup.object({
        paymentMethod: yup.string().required(),
        lines: yup.array().min(1, t('orders.emptyCart')),
      }),
    [t],
  );

  const paymentOptions = useMemo<{ value: PaymentMethod; label: string }[]>(
    () => [
      { value: 'CreditCard', label: t('paymentMethod.CreditCard') },
      { value: 'Pix', label: t('paymentMethod.Pix') },
    ],
    [t],
  );

  // as colunas dependem dos helpers do <FieldArray> (só existem no render) → fábrica memorizada
  const buildCartColumns = useCallback(
    ({ replace, remove }: Pick<CartHelpers, 'replace' | 'remove'>): ColumnsType<CartLine> => [
      { title: 'SKU', dataIndex: 'sku' },
      { title: t('inventory.product'), dataIndex: 'name' },
      { title: t('products.price'), dataIndex: 'price', align: 'right', render: formatCurrency },
      {
        title: t('inventory.quantity'),
        dataIndex: 'quantity',
        width: 120,
        render: (quantity: number, line, index) => (
          <InputNumber
            min={1}
            max={MAX_QUANTITY}
            value={quantity}
            aria-label={`qtd-${line.sku}`}
            onChange={(value) => replace(index, { ...line, quantity: value ?? 1 })}
          />
        ),
      },
      {
        title: t('orders.subtotal'),
        align: 'right',
        render: (_, line) => formatCurrency(line.price * line.quantity),
      },
      {
        key: 'remove',
        width: 60,
        render: (_, __, index) => <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(index)} />,
      },
    ],
    [t],
  );

  return { schema, paymentOptions, buildCartColumns };
}
