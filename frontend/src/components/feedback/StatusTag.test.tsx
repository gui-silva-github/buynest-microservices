import { render, screen } from '@testing-library/react';
import i18n from '@/i18n';
import { StatusTag } from './StatusTag';

describe('<StatusTag />', () => {
  beforeAll(() => i18n.changeLanguage('pt-BR'));

  it('traduz o status', () => {
    render(<StatusTag value="Blocked" />);
    expect(screen.getByText('Bloqueado')).toBeInTheDocument();
  });

  it('usa o próprio valor quando não há tradução', () => {
    render(<StatusTag value="Desconhecido" />);
    expect(screen.getByText('Desconhecido')).toBeInTheDocument();
  });
});