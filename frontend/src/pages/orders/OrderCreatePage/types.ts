import type { ArrayHelpers } from 'formik';
import type { PaymentMethod } from '@/types/orders';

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
