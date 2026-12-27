import { MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '@/contexts/ThemeContext';

/** Botão que alterna entre o tema claro e o escuro. */
export function ThemeToggle() {
  const { t } = useTranslation();
  const { isDark, toggle } = useThemeMode();
  const label = t(isDark ? 'layout.lightTheme' : 'layout.darkTheme');

  return (
    <Tooltip title={label}>
      <Button
        type="text"
        shape="circle"
        icon={isDark ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggle}
        aria-label={label}
      />
    </Tooltip>
  );
}
