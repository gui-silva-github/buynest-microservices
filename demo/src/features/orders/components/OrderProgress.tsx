import { CheckOutlined, CloseOutlined, LoadingOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Order } from '@/features/orders/types';
import { orderPhases, type PhaseState } from './orderPhases';

const STATE_ICON: Record<PhaseState, ReactNode> = {
  done: <CheckOutlined />,
  active: <LoadingOutlined />,
  error: <CloseOutlined />,
  waiting: null,
};

/** Faixa com as quatro fases do pedido. O detalhe de cada passo fica na OrderTimeline. */
export function OrderProgress({ order }: { order: Order }) {
  const { t } = useTranslation();

  return (
    <ol className="bn-progress" aria-label={t('orders.phases.title')}>
      {orderPhases(order).map(({ key, state }, index) => (
        <li key={key} className={`bn-progress-${state}`}>
          <span className="bn-progress-dot">{STATE_ICON[state] ?? index + 1}</span>
          <span className="bn-progress-text">
            <strong>{t(`orders.phases.${key}`)}</strong>
            <small>{t(`orders.phases.state.${state}`)}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}
