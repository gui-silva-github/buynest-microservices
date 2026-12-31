import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeModeProvider } from '@/contexts/ThemeContext';
import type { ThemeMode } from '@/theme/mode';
import { ThemeToggle } from './ThemeToggle';

const renderToggle = (initialMode: ThemeMode = 'light') =>
  render(
    <ThemeModeProvider initialMode={initialMode}>
      <ThemeToggle />
    </ThemeModeProvider>,
  );

describe('<ThemeToggle />', () => {
  beforeEach(() => {
    document.cookie = 'buynest.theme=; max-age=0; path=/';
    delete document.documentElement.dataset.theme;
  });

  it('alterna o tema e guarda a escolha', async () => {
    renderToggle();

    await userEvent.click(screen.getByRole('button', { name: 'Usar tema escuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.cookie).toContain('buynest.theme=dark');

    await userEvent.click(screen.getByRole('button', { name: 'Usar tema claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.cookie).toContain('buynest.theme=light');
  });

  it('começa no escuro quando o servidor leu a escolha do cookie', () => {
    renderToggle('dark');
    expect(screen.getByRole('button', { name: 'Usar tema claro' })).toBeInTheDocument();
  });
});
