import { useTranslation } from 'react-i18next';
import type { OrderStatus } from '@/features/orders/types';

export interface StatusCount {
  status: OrderStatus;
  count: number;
}

/** Barra única dividida pela proporção de pedidos em cada status, com a legenda em números. */
export function OrderStatusBar({ counts }: { counts: StatusCount[] }) {
  const { t } = useTranslation();
  const total = counts.reduce((sum, item) => sum + item.count, 0);

  return (
    <>
      <div className="bn-share" aria-hidden>
        {counts
          .filter((item) => item.count > 0)
          .map((item) => (
            <span
              key={item.status}
              className={`bn-share-${item.status.toLowerCase()}`}
              style={{ flexGrow: item.count }}
            />
          ))}
      </div>
      <ul className="bn-share-legend">
        {counts.map((item) => (
          <li key={item.status}>
            <span className={`bn-share-key bn-share-${item.status.toLowerCase()}`} />
            <span>{t(`status.${item.status}`)}</span>
            <strong>{item.count}</strong>
            <small>{total > 0 ? `${Math.round((item.count / total) * 100)}%` : '-'}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
