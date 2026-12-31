import {
  AppstoreOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  InboxOutlined,
  ShoppingCartOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Menu } from 'antd';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';

const ITEMS = [
  { key: '/', icon: <DashboardOutlined />, label: 'menu.dashboard' },
  { key: '/users', icon: <TeamOutlined />, label: 'menu.users', adminOnly: true },
  { key: '/products', icon: <AppstoreOutlined />, label: 'menu.products', adminOnly: true },
  { key: '/inventory', icon: <InboxOutlined />, label: 'menu.inventory' },
  { key: '/orders', icon: <ShoppingCartOutlined />, label: 'menu.orders' },
  { key: '/payments', icon: <CreditCardOutlined />, label: 'menu.payments' },
];

export function SideMenu({ onSelect }: { onSelect?: () => void }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  const items = ITEMS.filter((item) => isAdmin || !item.adminOnly);
  const selected = items.find(({ key }) => (key === '/' ? pathname === '/' : pathname.startsWith(key)))?.key;

  return (
    <Menu
      mode="inline"
      selectedKeys={selected ? [selected] : []}
      items={items.map(({ key, icon, label }) => ({ key, icon, label: <Link href={key}>{t(label)}</Link>, title: t(label) }))}
      onClick={onSelect}
    />
  );
}
