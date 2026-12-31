import { http } from '@/lib/http/client';
import type { ListParams, PagedResult } from '@/lib/http/types';
import type { CheckoutConfig, OrderPayment, Payment } from '@/features/payments/types';

export const PaymentsApi = {
    list: (params: ListParams) => http.get<PagedResult<Payment>>('/api/payments', params),
    /** Traz junto as instruções do Pix ou do 3D Secure enquanto o pagamento está pendente. */
    byOrder: (orderId: string) => http.get<OrderPayment>(`/api/payments/orders/${orderId}`),
    config: () => http.get<CheckoutConfig>('/api/payments/checkout/config'),
};

export const paymentKeys = {
    all: ['payments'] as const,
    list: (params: ListParams) => ['payments', 'list', params] as const,
    byOrder: (orderId: string) => ['payments', 'by-order', orderId] as const,
    /** Fora de "payments": não muda na sessão e não deve ser buscada de novo a cada pedido concluído. */
    config: ['payment-config'] as const,
};