import type { ArrayHelpers } from 'formik';
import type { ProductListItem } from '@/features/products/types';
import type { PaymentMethod } from './types';

export const MAX_QUANTITY = 999;

/** Linha do carrinho (o que a tela manipula; vira { productId, quantity } no DTO). */
export interface CartLine {
  productId: string;
  sku: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderForm {
  paymentMethod: PaymentMethod;
  lines: CartLine[];
}

/** Operações do <FieldArray name="lines"> usadas pelo carrinho. */
export type CartHelpers = Pick<ArrayHelpers, 'push' | 'replace' | 'remove'>;

/** Soma de preço × quantidade de todas as linhas. */
export const calcCartTotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

/** Produto já no carrinho → +1 na quantidade; senão adiciona uma linha nova. */
export function addProductToCart(lines: CartLine[], product: ProductListItem, { push, replace }: CartHelpers) {
  const index = lines.findIndex((l) => l.productId === product.id);

  if (index >= 0) {
    const line = lines[index];
    replace(index, { ...line, quantity: Math.min(line.quantity + 1, MAX_QUANTITY) });
    return;
  }

  push({
    productId: product.id,
    sku: product.sku,
    name: product.name,
    price: product.price,
    quantity: 1,
  } satisfies CartLine);
}
