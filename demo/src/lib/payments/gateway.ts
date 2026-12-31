import 'server-only';
import type { PaymentMethod } from '@/features/orders/types';
import type { PaymentInstructions, PaymentStatus } from '@/features/payments/types';

export const PENDING_TIMEOUT_MS = 30 * 60_000;

export interface ChargeRequest {
  orderId: string;
  tenantId: string;
  amount: number;
  method: PaymentMethod;
  /** "pm_...": nunca o número do cartão. */
  token?: string;
  createdAt: string;
}

export interface GatewayResult {
  status: PaymentStatus;
  reference?: string;
  reason?: string;
}

export interface PaymentGateway {
  /** Idempotente por pedido: chamar de novo nunca cobra duas vezes. */
  charge(request: ChargeRequest): Promise<GatewayResult>;
  getStatus(reference: string): Promise<GatewayResult>;
  /** Se a cobrança foi paga no meio do caminho, devolve Approved: vale o estado real. */
  cancel(reference: string, reason: string): Promise<GatewayResult>;
  refund(reference: string): Promise<void>;
  /** O que a pessoa ainda precisa fazer (QR Code do Pix, 3D Secure). */
  getInstructions(reference: string, createdAt: string): Promise<PaymentInstructions | null>;
}

/** Falha transitória (rede, 5xx, timeout): vale tentar de novo. */
export class ProviderUnavailableError extends Error {
  constructor(cause?: unknown) {
    super('Provedor de pagamento indisponível.', { cause });
    this.name = 'ProviderUnavailableError';
  }
}

const RETRY_DELAYS_MS = [250, 750];

/** Até 3 tentativas curtas. */
export async function withRetry<T>(action: () => Promise<T>, delays = RETRY_DELAYS_MS): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await action();
    } catch (error) {
      if (!(error instanceof ProviderUnavailableError) || attempt >= delays.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
    }
  }
}
