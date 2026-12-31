import type { PaymentMethod } from '@/features/orders/types';

export type PaymentStatus = 'Pending' | 'Approved' | 'Rejected';
export type PaymentProvider = 'Stripe' | 'Fake';

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  provider: PaymentProvider;
  status: PaymentStatus;
  providerReference: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string | null;
}

/** Cartão de teste: o token funciona no simulador (Fake) e na API do Stripe em modo teste. */
export interface TestCard {
  token: string;
  label: string;
  outcome: 'approved' | 'declined' | 'insufficient_funds' | 'expired_card';
}

/** Única fonte de configuração do pagamento. */
export interface CheckoutConfig {
  provider: PaymentProvider;
  /** Chave pk_... do Stripe, pública por definição. null no modo Fake ou se não foi configurada. */
  publishableKey: string | null;
  currency: string;
  testMode: boolean;
  /** No Stripe, o Pix depende de liberação na conta. */
  pixEnabled: boolean;
  /** Vazia em produção. */
  testCards: TestCard[];
}

/** O que o cliente precisa fazer para concluir um pagamento pendente (só um dos dois vem preenchido). */
export interface PaymentInstructions {
  /** Cartão com 3D Secure. */
  clientSecret: string | null;
  pix: PixInstructions | null;
}

export interface PixInstructions {
  copyPaste: string;
  qrCodeImageUrl: string | null;
  expiresAt: string | null;
  /** Página do Stripe que simula o pagamento; só vem em modo teste. */
  testPaymentUrl: string | null;
}

/** Pagamento de um pedido. */
export interface OrderPayment extends Payment {
  /** Prazo para pagar; null quando já foi decidido. */
  expiresAt: string | null;
  instructions: PaymentInstructions | null;
}
