import { AppstoreOutlined, CreditCardOutlined, ShoppingCartOutlined, WarningOutlined } from '@ant-design/icons';
import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import type { StatusCount } from '../components/OrderStatusBar';
import type { usePageData } from './usePageData';

type Api = ReturnType<typeof usePageData>;

const DANGER = 'var(--bn-danger)';

export interface StatCard {
  key: string;
  /** Listagem aberta ao clicar; vazio quando o perfil não tem acesso a ela. */
  to?: string;
  title: string;
  value: number;
  loading: boolean;
  icon: ReactNode;
  color: string;
  bg: string;
  /** Valor > 0 é ruim (ex.: estoque baixo) → número em vermelho. */
  danger?: boolean;
}

/** Valores derivados e memorizados: cards de indicadores e pedidos por status. */
export function usePageView({
  products,
  lowStock,
  pendingOrders,
  confirmedOrders,
  cancelledOrders,
  pendingPayments,
}: Api) {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const cards = useMemo<StatCard[]>(
    () => [
      {
        key: 'products',
        to: isAdmin ? '/products' : undefined,
        title: t('dashboard.products', { count: products.data?.totalCount ?? 0 }),
        value: products.data?.totalCount ?? 0,
        loading: products.isLoading,
        icon: <AppstoreOutlined />,
        color: 'var(--bn-heading)',
        bg: 'var(--bn-heading-soft)',
      },
      {
        key: 'lowStock',
        to: '/inventory',
        title: t('dashboard.lowStock', { count: lowStock.data?.totalCount ?? 0 }),
        value: lowStock.data?.totalCount ?? 0,
        loading: lowStock.isLoading,
        icon: <WarningOutlined />,
        color: DANGER,
        bg: 'var(--bn-danger-soft)',
        danger: true,
      },
      {
        key: 'pendingOrders',
        to: '/orders',
        title: t('dashboard.pendingOrders', { count: pendingOrders.data?.totalCount ?? 0 }),
        value: pendingOrders.data?.totalCount ?? 0,
        loading: pendingOrders.isLoading,
        icon: <ShoppingCartOutlined />,
        color: 'var(--bn-accent)',
        bg: 'var(--bn-accent-soft)',
      },
      {
        key: 'pendingPayments',
        to: '/payments',
        title: t('dashboard.pendingPayments', { count: pendingPayments.data?.totalCount ?? 0 }),
        value: pendingPayments.data?.totalCount ?? 0,
        loading: pendingPayments.isLoading,
        icon: <CreditCardOutlined />,
        color: 'var(--bn-warning)',
        bg: 'var(--bn-warning-soft)',
      },
    ],
    [
      t,
      isAdmin,
      products.data?.totalCount,
      products.isLoading,
      lowStock.data?.totalCount,
      lowStock.isLoading,
      pendingOrders.data?.totalCount,
      pendingOrders.isLoading,
      pendingPayments.data?.totalCount,
      pendingPayments.isLoading,
    ],
  );

  const statusCounts = useMemo<StatusCount[]>(
    () => [
      { status: 'Confirmed', count: confirmedOrders.data?.totalCount ?? 0 },
      { status: 'Pending', count: pendingOrders.data?.totalCount ?? 0 },
      { status: 'Cancelled', count: cancelledOrders.data?.totalCount ?? 0 },
    ],
    [confirmedOrders.data?.totalCount, pendingOrders.data?.totalCount, cancelledOrders.data?.totalCount],
  );

  return { cards, statusCounts };
}

/** Cor do número do card: vermelho só quando é um indicador de alerta com valor > 0. */
export const statValueColor = (card: StatCard) => (card.danger && card.value > 0 ? DANGER : 'var(--bn-heading)');
