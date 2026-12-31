import 'server-only';
import type { TestCard } from '@/features/payments/types';
import { translateDecline } from './decline-reasons';
import { PENDING_TIMEOUT_MS, type PaymentGateway } from './gateway';

export const APPROVAL_LIMIT = 5000;
const PIX_PREFIX = 'fake_pix_';

/** Tokens de teste do Stripe: o simulador entende os mesmos. */
export const TEST_CARDS: TestCard[] = [
  { token: 'pm_card_visa', label: 'Visa •••• 4242', outcome: 'approved' },
  { token: 'pm_card_chargeDeclined', label: 'Visa •••• 0002', outcome: 'declined' },
  { token: 'pm_card_chargeDeclinedInsufficientFunds', label: 'Visa •••• 9995', outcome: 'insufficient_funds' },
  { token: 'pm_card_chargeDeclinedExpiredCard', label: 'Visa •••• 0069', outcome: 'expired_card' },
];

const DECLINES: Record<string, string> = {
  pm_card_chargeDeclined: 'card_declined',
  pm_card_chargeDeclinedInsufficientFunds: 'insufficient_funds',
  pm_card_chargeDeclinedExpiredCard: 'expired_card',
};

/**
 * Provedor simulado e sem estado: a referência sai do pedido, então repetir a cobrança dá sempre o mesmo resultado.
 * Quem aprova o Pix depois de 20 s é settle_due_payments, no banco.
 */
export const fakeGateway: PaymentGateway = {
  async charge({ orderId, amount, method, token = '' }) {
    if (method === 'Pix') return { status: 'Pending', reference: `${PIX_PREFIX}${orderId}` };

    const reference = `fake_ch_${orderId}`;
    // cartão desconhecido não é aprovado por engano
    const decline =
      DECLINES[token] ??
      (token !== 'pm_card_visa' ? 'card_declined' : amount > APPROVAL_LIMIT ? 'amount_too_large' : undefined);
    return decline
      ? { status: 'Rejected', reference, reason: translateDecline(decline) }
      : { status: 'Approved', reference };
  },

  getStatus: async (reference) => ({ status: 'Pending', reference }),

  cancel: async (reference, reason) => ({ status: 'Rejected', reference, reason }),

  refund: async () => undefined,

  async getInstructions(reference, createdAt) {
    if (!reference.startsWith(PIX_PREFIX)) return null;
    return {
      clientSecret: null,
      pix: {
        copyPaste: `PIX-SIMULADO-BUYNEST-NAO-PAGAR-${reference.slice(PIX_PREFIX.length)}`,
        qrCodeImageUrl: null,
        expiresAt: new Date(new Date(createdAt).getTime() + PENDING_TIMEOUT_MS).toISOString(),
        testPaymentUrl: null,
      },
    };
  },
};
