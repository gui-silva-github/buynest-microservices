import type { ColumnsType } from 'antd/es/table';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import * as yup from 'yup';
import { StatusTag } from '@/components/feedback/StatusTag';
import type { ManualMovementType, StockMovement } from '@/types/inventory';
import { formatDateTime, formatText, shortId } from '@/utils/format';
import type { usePageData } from './usePageData';
import type { MinimumForm, MovementForm } from './usePageActions';

type Api = ReturnType<typeof usePageData>;

const MOVEMENT_TYPES: ManualMovementType[] = ['Entry', 'Exit', 'Adjustment'];

export const EMPTY_MOVEMENT: MovementForm = { type: 'Entry', quantity: null, reason: '' };

const deltaColor = (value: number) => (value > 0 ? 'var(--bn-success-strong)' : value < 0 ? 'var(--bn-danger-strong)' : undefined);

/** Valores derivados e memorizados: schema, colunas, cards de saldo e opções. */
export function usePageView({ item }: Api) {
  const { t } = useTranslation();
  const data = item.data;

  const movementSchema = useMemo(
    () =>
      yup.object({
        type: yup.string().required(),
        quantity: yup
          .number()
          .nullable()
          .required(t('validation.required'))
          .when('type', {
            // ajuste informa o novo saldo (pode ser 0); entrada/saída exigem quantidade positiva
            is: 'Adjustment',
            then: (s) => s.min(0, t('validation.min', { min: 0 })),
            otherwise: (s) => s.moreThan(0, t('validation.min', { min: 1 })),
          }),
        reason: yup.string().max(300),
      }),
    [t],
  );

  const columns = useMemo<ColumnsType<StockMovement>>(
    () => [
      { title: t('common.date'), dataIndex: 'createdAt', render: formatDateTime },
      {
        title: t('inventory.movementType'),
        dataIndex: 'type',
        render: (v: string) => <StatusTag value={v} namespace="movement" />,
      },
      {
        title: t('inventory.delta'),
        dataIndex: 'quantityDelta',
        render: (v: number) => <span style={{ color: deltaColor(v) }}>{v > 0 ? `+${v}` : v}</span>,
      },
      { title: t('inventory.balanceAfter'), dataIndex: 'balanceAfter' },
      { title: t('inventory.reason'), dataIndex: 'reason', render: formatText },
      { title: t('inventory.order'), dataIndex: 'orderId', render: (v: string | null) => (v ? shortId(v) : '-') },
      {
        title: t('common.user'),
        dataIndex: 'createdBy',
        render: (v: string | null) => v ?? t('inventory.system'),
      },
    ],
    [t],
  );

  const stats = useMemo(
    () =>
      data
        ? [
            { title: t('inventory.onHand'), value: data.quantityOnHand, danger: false },
            { title: t('inventory.reserved'), value: data.quantityReserved, danger: false },
            { title: t('inventory.available'), value: data.quantityAvailable, danger: data.isBelowMinimum },
          ]
        : [],
    [t, data],
  );

  const minimumInitialValues = useMemo<MinimumForm>(
    () => ({ minimum: data?.minimumQuantity ?? null }),
    [data?.minimumQuantity],
  );

  const movementTypeOptions = useMemo(
    () => MOVEMENT_TYPES.map((m) => ({ value: m, label: t(`movement.${m}`) })),
    [t],
  );

  return { movementSchema, columns, stats, minimumInitialValues, movementTypeOptions };
}
