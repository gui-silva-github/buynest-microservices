import { http } from '@/api/httpClient';
import type { ListParams, PagedResult } from '@/types/api';
import type { Order, OrderListItem, PlaceOrderDto } from '@/types/orders';

export const OrdersApi = {
    list: (params: ListParams) => http.get<PagedResult<OrderListItem>>('/api/orders', params),
    getById: (id: string) => http.get<Order>(`/api/orders/${id}`),
    /** idempotencyKey: repetir a chamada com a mesma chave devolve o mesmo pedido. */
    place: (dto: PlaceOrderDto, idempotencyKey: string) =>
        http.post<{ id: string }>('/api/orders', dto, { 'Idempotency-Key': idempotencyKey }),
};

export const orderKeys = {
    all: ['orders'] as const,
    list: (params: ListParams) => ['orders', 'list', params] as const,
    detail: (id: string) => ['orders', 'detail', id] as const,
};