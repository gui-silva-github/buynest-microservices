import {
  CheckCircleFilled,
  CloseCircleFilled,
  CreditCardOutlined,
  InboxOutlined,
  LoadingOutlined,
  QrcodeOutlined,
  RollbackOutlined,
  ShoppingCartOutlined,
  StopOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { Timeline, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { brand } from '@/theme';
import type { Order, OrderTimelineEntry, OrderTimelineStep } from '@/types/orders';
import { formatDateTime } from '@/utils/format';

type Tone = 'info' | 'success' | 'error' | 'warning';

const TONE_COLOR: Record<Tone, string> = {
  info: 'var(--bn-heading)',
  success: 'var(--bn-success)',
  error: 'var(--bn-danger)',
  warning: brand.amber,
};

const STEP_TONE: Record<OrderTimelineStep, Tone> = {
  OrderPlaced: 'info',
  StockReserved: 'success',
  StockReservationFailed: 'error',
  PaymentRequested: 'info',
  PaymentApproved: 'success',
  PaymentRejected: 'error',
  StockConfirmed: 'success',
  StockReleased: 'warning',
  OrderConfirmed: 'success',
  OrderCancelled: 'error',
};

const STEP_ICON: Record<OrderTimelineStep, ReactNode> = {
  OrderPlaced: <ShoppingCartOutlined />,
  StockReserved: <InboxOutlined />,
  StockReservationFailed: <CloseCircleFilled />,
  PaymentRequested: <CreditCardOutlined />,
  PaymentApproved: <CheckCircleFilled />,
  PaymentRejected: <CloseCircleFilled />,
  StockConfirmed: <InboxOutlined />,
  StockReleased: <RollbackOutlined />,
  OrderConfirmed: <TrophyOutlined />,
  OrderCancelled: <StopOutlined />,
};

/** Etapas do caminho feliz: 1 = estoque, 2 = pagamento, 3 = conclusão. */
const PHASES = ['', 'stock', 'payment', 'finish'] as const;
const FAILURES: OrderTimelineStep[] = ['StockReservationFailed', 'PaymentRejected', 'StockReleased'];

/** O que a saga está fazendo agora, a partir do último passo registrado. */
function nextAction(last: OrderTimelineStep | undefined, paymentMethod: string) {
  if (!last || last === 'OrderPlaced') return { key: 'reservingStock', phase: 1 };
  if (last === 'StockReserved') return { key: 'requestingPayment', phase: 2 };
  if (last === 'PaymentRequested')
    return { key: paymentMethod === 'Pix' ? 'awaitingPix' : 'processingPayment', phase: 2 };
  if (FAILURES.includes(last)) return { key: 'cancelling', phase: 3 };
  return { key: 'confirming', phase: 3 };
}

const dot = (color: string, icon: ReactNode) => (
  <span className="bn-timeline-dot" style={{ color }}>
    {icon}
  </span>
);

/**
 * Linha do tempo da saga: passos concluídos (vindos do backend), o passo em andamento e os próximos.
 * Atualiza sozinha: a tela de detalhe acrescenta o passo a cada evento "OrderTimelineUpdated".
 */
export function OrderTimeline({ order }: { order: Order }) {
  const { t } = useTranslation();
  const entries = order.timeline;
  const startedAt = entries[0] ? new Date(entries[0].occurredAt).getTime() : 0;

  const describe = (entry: OrderTimelineEntry) => {
    if (entry.step === 'OrderPlaced' || entry.step === 'PaymentRequested')
      return entry.detail ? t(`paymentMethod.${entry.detail}`, { defaultValue: entry.detail }) : null;
    return entry.detail;
  };

  const elapsed = (entry: OrderTimelineEntry) => {
    const seconds = (new Date(entry.occurredAt).getTime() - startedAt) / 1000;
    return seconds > 0 ? `+${seconds.toLocaleString(undefined, { maximumFractionDigits: 1 })} s` : null;
  };

  const done = entries.map((entry) => {
    const color = TONE_COLOR[STEP_TONE[entry.step]];
    const icon =
      entry.step === 'PaymentRequested' && entry.detail === 'Pix' ? (
        <QrcodeOutlined />
      ) : (
        STEP_ICON[entry.step]
      );
    return {
      key: entry.step,
      dot: dot(color, icon),
      children: (
        <div className="bn-timeline-item">
          <div className="bn-timeline-title">
            <span>{t(`orders.timeline.steps.${entry.step}`)}</span>
            {elapsed(entry) && <span className="bn-timeline-elapsed">{elapsed(entry)}</span>}
          </div>
          {describe(entry) && (
            <Typography.Text type={STEP_TONE[entry.step] === 'error' ? 'danger' : 'secondary'}>
              {describe(entry)}
            </Typography.Text>
          )}
          <div className="bn-timeline-time">{formatDateTime(entry.occurredAt)}</div>
        </div>
      ),
    };
  });

  const pending = [];
  if (order.status === 'Pending') {
    const last = entries.at(-1)?.step;
    const next = nextAction(last, order.paymentMethod);
    pending.push({
      key: 'next',
      dot: dot(brand.teal, <LoadingOutlined />),
      children: (
        <div className="bn-timeline-item">
          <div className="bn-timeline-title" style={{ color: 'var(--bn-accent)' }}>
            {t(`orders.timeline.inProgress.${next.key}`)}
          </div>
          <Typography.Text type="secondary">{t('orders.timeline.live')}</Typography.Text>
        </div>
      ),
    });
    if (!last || !FAILURES.includes(last)) {
      for (let phase = next.phase + 1; phase < PHASES.length; phase++) {
        pending.push({
          key: PHASES[phase],
          dot: <span className="bn-timeline-dot bn-timeline-dot-upcoming" />,
          children: (
            <div className="bn-timeline-item">
              <Typography.Text type="secondary">
                {t(`orders.timeline.upcoming.${PHASES[phase]}`)}
              </Typography.Text>
            </div>
          ),
        });
      }
    }
  }

  return <Timeline className="bn-timeline" items={[...done, ...pending]} />;
}