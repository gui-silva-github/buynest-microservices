import { ArrowRightOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Button, Card, Col, Empty, Flex, Row, Skeleton, Typography } from 'antd';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { StatusTag } from '@/components/feedback/StatusTag';
import { useAuth } from '@/contexts/AuthContext';
import { brand } from '@/theme';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { OrderStatusBar } from './components/OrderStatusBar';
import { usePageData } from './hooks/usePageData';
import { usePageActions } from './hooks/usePageActions';
import { statValueColor, usePageView } from './hooks/usePageView';
import { usePageState } from './hooks/usePageState';

/** Painel: indicadores, últimos pedidos, itens para repor e o feed de eventos em tempo real. */
export default function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const states = usePageState();
  const api = usePageData();
  usePageActions(states);
  const { cards, statusCounts } = usePageView(api);

  const { events } = states;
  const orders = api.recentOrders.data?.items ?? [];
  const lowStock = api.lowStock.data?.items ?? [];

  const seeAll = (to: string) => (
    <Link to={to} className="bn-see-all">
      {t('dashboard.seeAll')} <ArrowRightOutlined />
    </Link>
  );

  return (
    <>
      <section className="bn-welcome">
        <div>
          <h1>{t('dashboard.greeting', { name: user?.name.split(' ')[0] })}</h1>
          <p>{t('dashboard.subtitle')}</p>
        </div>
        <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => navigate('/orders/new')}>
          {t('orders.new')}
        </Button>
      </section>

      <Row gutter={[16, 16]}>
        {cards.map((card) => {
          const content = (
            <Card loading={card.loading} className="bn-stat">
              <Flex align="center" gap={16}>
                <span className="bn-stat-icon" style={{ color: card.color, background: card.bg }}>
                  {card.icon}
                </span>
                <div>
                  <div className="bn-stat-value" style={{ color: statValueColor(card) }}>
                    {card.value}
                  </div>
                  <Typography.Text type="secondary">{card.title}</Typography.Text>
                </div>
              </Flex>
            </Card>
          );
          return (
            <Col key={card.key} xs={24} sm={12} xl={6}>
              {card.to ? (
                <Link to={card.to} className="bn-stat-link">
                  {content}
                </Link>
              ) : (
                content
              )}
            </Col>
          );
        })}

        <Col xs={24} xl={15}>
          <Card title={t('dashboard.recentOrders')} extra={seeAll('/orders')} className="bn-panel">
            {api.recentOrders.isLoading ? (
              <Skeleton active />
            ) : orders.length === 0 ? (
              <Empty description={t('dashboard.noOrders')} />
            ) : (
              <ul className="bn-list">
                {orders.map((order) => (
                  <li key={order.id}>
                    <Link to={`/orders/${order.id}`}>
                      <span className="bn-list-main">
                        <span className="bn-code">{order.number}</span>
                        <small>
                          {order.customerName} · {formatDateTime(order.createdAt)}
                        </small>
                      </span>
                      <strong className="bn-list-value">{formatCurrency(order.total)}</strong>
                      <StatusTag value={order.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card
            title={
              <Flex align="center" gap={8}>
                <ThunderboltOutlined style={{ color: brand.teal }} />
                {t('dashboard.liveEvents')}
              </Flex>
            }
            extra={
              <span className="bn-live">
                <span className="bn-live-dot" />
                {t('orders.timeline.liveBadge')}
              </span>
            }
            className="bn-panel"
          >
            {events.length === 0 ? (
              <Empty description={t('dashboard.noEvents')} />
            ) : (
              <ul className="bn-list" aria-live="polite">
                {events.map((event) => (
                  <li key={`${event.orderId}-${event.status}`} className="bn-list-new">
                    <Link to={`/orders/${event.orderId}`}>
                      <span className="bn-list-main">
                        <span className="bn-code">{event.number}</span>
                        <small>{event.reason ?? event.at.toLocaleTimeString()}</small>
                      </span>
                      <StatusTag value={event.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={15}>
          <Card title={t('dashboard.restock')} extra={seeAll('/inventory')} className="bn-panel">
            {api.lowStock.isLoading ? (
              <Skeleton active />
            ) : lowStock.length === 0 ? (
              <Empty description={t('dashboard.stockOk')} />
            ) : (
              <ul className="bn-list">
                {lowStock.map((item) => (
                  <li key={item.id}>
                    <Link to={`/inventory/${item.productId}`}>
                      <span className="bn-list-main">
                        <strong>{item.productName}</strong>
                        <small>{item.sku}</small>
                      </span>
                      <span className="bn-list-stock">
                        {t('dashboard.stockOf', {
                          available: item.quantityAvailable,
                          minimum: item.minimumQuantity,
                        })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Col>

        <Col xs={24} xl={9}>
          <Card title={t('dashboard.ordersByStatus')} className="bn-panel">
            <OrderStatusBar counts={statusCounts} />
          </Card>
        </Col>
      </Row>
    </>
  );
}
