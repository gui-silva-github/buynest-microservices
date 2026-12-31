'use client';

import { Alert, Card, Col, Descriptions, Row, Skeleton, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadError } from '@/components/feedback/LoadError';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PageHeader } from '@/components/layout/PageHeader';
import { paymentKeys, PaymentsApi } from '@/features/payments/api';
import { PaymentDetails } from '@/features/payments/components/PaymentDetails';
import { useApiQuery } from '@/hooks/api/useApiQuery';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { orderKeys, OrdersApi } from '../api';
import { mayHavePayment, withLiveSteps } from '../live-steps';
import type { OrderItem, OrderTimelineUpdatedEvent } from '../types';
import { useOrderTimelineEvents } from '../useOrderEvents';
import { OrderProgress } from './OrderProgress';
import { OrderTimeline } from './OrderTimeline';

/** Plano B se o Realtime cair: enquanto pendente, confere o pedido de tempos em tempos. */
const ORDER_POLL_MS = 15_000;
const PAYMENT_POLL_MS = 2_000;
/** Com o QR Code ou a autenticação na tela, basta conferir de vez em quando. */
const PAYMENT_WAITING_POLL_MS = 10_000;

/**
 * Cada passo chega pelo Realtime e entra direto na linha do tempo. A consulta do pagamento também faz o Pix avançar no
 * servidor enquanto a tela está aberta.
 */
export function OrderDetailsPage({ id }: { id: string }) {
  const { t } = useTranslation();
  const [liveSteps, setLiveSteps] = useState<OrderTimelineUpdatedEvent[]>([]);
  useOrderTimelineEvents(id, (event) => setLiveSteps((steps) => [...steps, event]));

  const orderQuery = useApiQuery({
    queryKey: orderKeys.detail(id),
    fetcher: () => OrdersApi.getById(id),
    refetchInterval: (query) => (query.state.data?.status === 'Pending' ? ORDER_POLL_MS : false),
  });
  const order = useMemo(
    () => orderQuery.data && withLiveSteps(orderQuery.data, liveSteps),
    [orderQuery.data, liveSteps],
  );

  const payment = useApiQuery({
    queryKey: paymentKeys.byOrder(id),
    fetcher: () => PaymentsApi.byOrder(id),
    enabled: !!order && mayHavePayment(order),
    // o pedido pode ser decidido antes desta cópia do pagamento: continua até os dois saírem de "Pendente"
    refetchInterval: (query) => {
      const current = query.state.data;
      if (order?.status !== 'Pending' && current?.status !== 'Pending') return false;
      return current?.instructions ? PAYMENT_WAITING_POLL_MS : PAYMENT_POLL_MS;
    },
  });

  const itemColumns = useMemo<ColumnsType<OrderItem>>(
    () => [
      {
        title: t('common.sku'),
        dataIndex: 'sku',
        render: (value: string) => <span className="bn-code">{value}</span>,
      },
      { title: t('inventory.product'), dataIndex: 'productName' },
      { title: t('products.price'), dataIndex: 'unitPrice', align: 'right', render: formatCurrency },
      { title: t('inventory.quantity'), dataIndex: 'quantity', align: 'right' },
      { title: t('orders.subtotal'), dataIndex: 'subtotal', align: 'right', render: formatCurrency },
    ],
    [t],
  );

  if (orderQuery.isLoading) return <Skeleton active />;
  if (!order) return <LoadError error={orderQuery.error} onRetry={() => void orderQuery.refetch()} />;

  return (
    <>
      <PageHeader backTo="/orders" title={order.number} subtitle={<StatusTag value={order.status} />} />

      <OrderProgress order={order} />

      {order.cancelReason && (
        <Alert
          style={{ marginBottom: 16 }}
          type="error"
          showIcon
          title={t('orders.cancelled')}
          description={order.cancelReason}
        />
      )}

      <Row gutter={16}>
        <Col xs={24} lg={15}>
          <Card title={t('orders.items')} styles={{ body: { padding: 0 } }} style={{ marginBottom: 16 }}>
            <Table<OrderItem>
              rowKey="productId"
              dataSource={order.items}
              pagination={false}
              columns={itemColumns}
              scroll={{ x: 'max-content' }}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={4} align="right">
                    <strong>{t('orders.total')}</strong>
                  </Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right">
                    <strong>{formatCurrency(order.total)}</strong>
                  </Table.Summary.Cell>
                </Table.Summary.Row>
              )}
            />
          </Card>
          <Card title={t('orders.details')} style={{ marginBottom: 16 }}>
            <Descriptions size="small" column={1}>
              <Descriptions.Item label={t('orders.customer')}>{order.customerName}</Descriptions.Item>
              <Descriptions.Item label={t('common.createdAt')}>{formatDateTime(order.createdAt)}</Descriptions.Item>
              <Descriptions.Item label={t('common.updatedAt')}>{formatDateTime(order.updatedAt)}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>
        <Col xs={24} lg={9}>
          <Card
            title={t('orders.timeline.title')}
            extra={
              order.status === 'Pending' && (
                <span className="bn-live">
                  <span className="bn-live-dot" />
                  {t('orders.timeline.liveBadge')}
                </span>
              )
            }
            style={{ marginBottom: 16 }}
          >
            <OrderTimeline order={order} />
          </Card>
          <Card title={t('orders.payment')} style={{ marginBottom: 16 }}>
            <PaymentDetails payment={payment.data} noStock={!mayHavePayment(order) && order.status === 'Cancelled'} />
          </Card>
        </Col>
      </Row>
    </>
  );
}
