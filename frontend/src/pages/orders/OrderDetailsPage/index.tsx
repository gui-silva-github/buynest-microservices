import { Alert, Card, Col, Descriptions, Result, Row, Skeleton, Table } from 'antd';
import { useTranslation } from 'react-i18next';
import { StatusTag } from '@/components/feedback/StatusTag';
import { PageHeader } from '@/components/layout/PageHeader';
import { OrderProgress } from '@/components/orders/OrderProgress';
import { OrderTimeline } from '@/components/orders/OrderTimeline';
import type { OrderItem } from '@/types/orders';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { PaymentDetails } from './components/PaymentDetails';
import { usePageData } from './hooks/usePageData';
import { usePageView } from './hooks/usePageView';

/**
 * O pedido nasce "Pendente" e muda sozinho (saga + WebSocket). Esta tela não depende de polling:
 * cada passo chega pelo WebSocket e entra direto na linha do tempo.
 */
export default function OrderDetailsPage() {
  const { t } = useTranslation();

  const api = usePageData();
  const { itemColumns, isPending } = usePageView(api);

  const { data: order, isLoading, error } = api.order;

  if (isLoading) return <Skeleton active />;
  if (error || !order) return <Result status="404" title={error?.message ?? t('errors.title')} />;

  return (
    <>
      <PageHeader backTo="/orders" title={order.number} subtitle={<StatusTag value={order.status} />} />

      <OrderProgress order={order} />

      {order.cancelReason && (
        <Alert
          style={{ marginBottom: 16 }}
          type="error"
          showIcon
          message={t('orders.cancelled')}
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
          <Card title={t('orders.details')}>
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
              isPending && (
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
            <PaymentDetails payment={api.payment.data} stripeLiveMode={api.stripeConfig && !api.stripeConfig.testMode} />
          </Card>
        </Col>
      </Row>
    </>
  );
}
