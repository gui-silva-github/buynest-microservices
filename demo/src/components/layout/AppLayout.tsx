'use client';

import { LogoutOutlined, MenuOutlined, ShopOutlined } from '@ant-design/icons';
import { Avatar, Button, Drawer, Flex, Layout, Segmented, Tooltip, Typography } from 'antd';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import type { CurrentUser } from '@/features/auth/types';
import { RealtimeBridge } from '@/features/orders/components/RealtimeBridge';
import { leaveWith } from '@/lib/navigation';
import { brand } from '@/theme';
import { BrandLogo } from './BrandLogo';
import { SideMenu } from './SideMenu';
import { ThemeToggle } from './ThemeToggle';

const SIDER_WIDTH = 240;

export function AppLayout({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <AuthProvider user={user}>
      <RealtimeBridge />
      <Frame>{children}</Frame>
    </AuthProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider
        className="bn-sider"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        breakpoint="lg"
        width={SIDER_WIDTH}
        style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'auto' }}
      >
        <Link
          href="/"
          style={{
            display: 'flex',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? '20px 0 24px' : '20px 24px 24px',
          }}
        >
          <BrandLogo compact={collapsed} />
        </Link>
        <SideMenu />
      </Layout.Sider>

      <Drawer
        className="bn-drawer"
        placement="left"
        size={SIDER_WIDTH}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        closable={false}
        aria-label={t('actions.openMenu')}
      >
        <div style={{ padding: '20px 24px 24px' }}>
          <BrandLogo />
        </div>
        <SideMenu onSelect={() => setDrawerOpen(false)} />
      </Drawer>

      <Layout style={{ minWidth: 0 }}>
        <Layout.Header className="bn-header">
          <Flex justify="space-between" align="center" gap={8} style={{ height: '100%' }}>
            <Flex align="center" gap={8} style={{ minWidth: 0 }}>
              <Button
                className="bn-menu-button"
                type="text"
                icon={<MenuOutlined />}
                onClick={() => setDrawerOpen(true)}
                aria-label={t('actions.openMenu')}
              />
              <Flex
                align="center"
                gap={8}
                className="bn-tenant-pill"
                style={{
                  padding: '4px 12px',
                  borderRadius: 999,
                  background: 'var(--bn-accent-soft)',
                  color: 'var(--bn-accent)',
                  lineHeight: 1.6,
                }}
              >
                <ShopOutlined />
                <Typography.Text style={{ color: 'inherit', fontWeight: 600 }}>{user.tenantName}</Typography.Text>
              </Flex>
            </Flex>

            <Flex align="center" className="bn-header-actions">
              <Segmented
                size="small"
                aria-label={t('layout.language')}
                value={i18n.resolvedLanguage}
                options={[
                  { label: 'PT', value: 'pt-BR' },
                  { label: 'EN', value: 'en-US' },
                ]}
                onChange={(language) => void i18n.changeLanguage(String(language))}
              />
              <ThemeToggle />
              <Flex align="center" gap={10}>
                <Avatar
                  style={{ background: `linear-gradient(135deg, ${brand.navy}, ${brand.teal})`, fontWeight: 600 }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </Avatar>
                <div className="bn-header-user-text" style={{ lineHeight: 1.25 }}>
                  <div style={{ fontWeight: 600, color: 'var(--bn-heading)' }}>{user.name}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {t(`roles.${user.role}`)}
                  </Typography.Text>
                </div>
              </Flex>
              <Tooltip title={t('layout.logout')}>
                <Button
                  type="text"
                  shape="circle"
                  icon={<LogoutOutlined />}
                  onClick={() => leaveWith(() => void logout())}
                  aria-label={t('layout.logout')}
                />
              </Tooltip>
            </Flex>
          </Flex>
        </Layout.Header>

        <Layout.Content className="bn-content">{children}</Layout.Content>
      </Layout>
    </Layout>
  );
}
