import { theme as antdTheme, type ThemeConfig } from 'antd';

/** Cores da marca BuyNest, tiradas da logo: casa/ninho (marinho), cesta (turquesa) e cadeado (âmbar). */
export const brand = {
  navy: '#0b2a5b',
  navyDark: '#071d40',
  teal: '#119fa9',
  tealDark: '#0b7f88',
  tealSoft: '#e6f6f7',
  amber: '#e09d35',
  surface: '#f4f7fb',
  border: '#e3e9f1',
} as const;

/** Tokens de tema do Ant Design: turquesa como ação primária, marinho no texto e nos títulos. */
export const lightTheme: ThemeConfig = {
  token: {
    colorPrimary: brand.teal,
    colorLink: brand.tealDark,
    colorInfo: brand.teal,
    colorSuccess: '#16a34a',
    colorWarning: brand.amber,
    colorError: '#dc2626',
    colorTextBase: '#14213d',
    colorBgLayout: brand.surface,
    colorBorderSecondary: brand.border,
    borderRadius: 10,
    borderRadiusLG: 14,
    controlHeight: 38,
    fontFamily: "var(--font-inter), system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    boxShadowTertiary: '0 1px 2px rgba(11, 42, 91, 0.04), 0 4px 16px rgba(11, 42, 91, 0.06)',
  },
  components: {
    Layout: {
      siderBg: brand.navyDark,
      headerBg: 'rgba(255, 255, 255, 0.85)',
      headerHeight: 64,
      triggerBg: 'transparent',
      triggerColor: '#b8c7de',
    },
    Menu: {
      itemBg: 'transparent',
      // o Menu só existe na barra lateral, que é marinho nos dois temas
      itemColor: '#b8c7de',
      itemHoverBg: 'rgba(255, 255, 255, 0.07)',
      itemHoverColor: '#ffffff',
      itemSelectedBg: 'rgba(79, 209, 217, 0.16)',
      itemSelectedColor: '#6fe0e7',
      itemBorderRadius: 10,
      itemMarginInline: 12,
      itemHeight: 44,
      iconSize: 17,
      activeBarBorderWidth: 0,
    },
    Typography: { colorTextHeading: brand.navy, fontWeightStrong: 700 },
    Card: { headerFontSize: 16 },
    Table: {
      headerBg: '#f8fafc',
      headerColor: '#64748b',
      headerSplitColor: 'transparent',
      headerBorderRadius: 0,
      borderColor: '#eef2f7',
      rowHoverBg: '#f3fafb',
      rowSelectedBg: brand.tealSoft,
      cellPaddingBlock: 14,
      cellPaddingInline: 20,
      footerBg: '#f8fafc',
    },
    Pagination: { itemActiveBg: brand.tealSoft },
    Timeline: { itemPaddingBottom: 22, tailColor: brand.border, dotBg: 'transparent', dotSize: 28 },
    Button: { primaryShadow: '0 4px 12px rgba(17, 159, 169, 0.25)', fontWeight: 500 },
    Statistic: { contentFontSize: 30 },
    Tag: { borderRadiusSM: 6 },
  },
};

/** Superfícies do tema escuro: os mesmos tons das variáveis --bn-* do globals.css. */
const dark = {
  bg: '#0b1220',
  surface: '#131c2e',
  surfaceAlt: '#18233a',
  border: '#263349',
  borderSoft: '#1f2b40',
  heading: '#e2eaf6',
  muted: '#a3b1c6',
  accent: '#4fd1d9',
  accentSoft: '#12353d',
} as const;

/** Tema escuro: parte do claro (medidas, fontes, raios) e troca só as cores. */
export const darkTheme: ThemeConfig = {
  algorithm: antdTheme.darkAlgorithm,
  token: {
    ...lightTheme.token,
    colorLink: dark.accent,
    colorTextBase: dark.heading,
    colorTextDescription: '#8595ac',
    colorBgBase: dark.bg,
    colorBgLayout: dark.bg,
    colorBgContainer: dark.surface,
    colorBgElevated: dark.surfaceAlt,
    colorBorder: '#34435c',
    colorBorderSecondary: dark.border,
    boxShadowTertiary: '0 1px 2px rgba(0, 0, 0, 0.3), 0 4px 16px rgba(0, 0, 0, 0.25)',
  },
  components: {
    ...lightTheme.components,
    Layout: {
      ...lightTheme.components?.Layout,
      headerBg: 'rgba(19, 28, 46, 0.85)',
    },
    Typography: { ...lightTheme.components?.Typography, colorTextHeading: dark.heading },
    Table: {
      ...lightTheme.components?.Table,
      headerBg: dark.surfaceAlt,
      headerColor: dark.muted,
      borderColor: dark.borderSoft,
      rowHoverBg: dark.surfaceAlt,
      rowSelectedBg: dark.accentSoft,
      footerBg: dark.surfaceAlt,
    },
    Pagination: { itemActiveBg: dark.accentSoft },
    Timeline: { ...lightTheme.components?.Timeline, tailColor: dark.border },
  },
};
