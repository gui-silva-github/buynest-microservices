import type { ProductListItem } from '@/types/catalog';
import type { CartHelpers, CartLine } from './types';

/** Soma de preço × quantidade de todas as linhas. */
export const calcCartTotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

/** Produto já no carrinho → +1 na quantidade; senão adiciona uma linha nova. */
export function addProductToCart(lines: CartLine[], product: ProductListItem, { push, replace }: CartHelpers) {
  const index = lines.findIndex((l) => l.productId === product.id);

  if (index >= 0) {
    const line = lines[index];
    replace(index, { ...line, quantity: line.quantity + 1 });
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
