import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeModeProvider } from '@/contexts/ThemeContext';
import i18n from '@/i18n';
import { ThemeToggle } from './ThemeToggle';

const renderToggle = () =>
  render(
    <ThemeModeProvider>
      <ThemeToggle />
    </ThemeModeProvider>,
  );

describe('<ThemeToggle />', () => {
  beforeAll(() => i18n.changeLanguage('pt-BR'));
  beforeEach(() => {
    localStorage.removeItem('buynest.theme');
    delete document.documentElement.dataset.theme;
  });

  it('alterna o tema e guarda a escolha', async () => {
    renderToggle();

    await userEvent.click(screen.getByRole('button', { name: 'Usar tema escuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('buynest.theme')).toBe('dark');

    await userEvent.click(screen.getByRole('button', { name: 'Usar tema claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('buynest.theme')).toBe('light');
  });

  it('começa no escuro quando o index.html já aplicou o tema', () => {
    document.documentElement.dataset.theme = 'dark';
    renderToggle();
    expect(screen.getByRole('button', { name: 'Usar tema claro' })).toBeInTheDocument();
  });
});
