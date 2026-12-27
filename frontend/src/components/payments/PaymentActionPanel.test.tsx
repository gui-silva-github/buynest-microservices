import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import i18n from '@/i18n';
import type { OrderPayment } from '@/types/payments';
import { PaymentActionPanel } from './PaymentActionPanel';

const renderPix = (testPaymentUrl: string | null) => {
  const pix = { copyPaste: '000201', qrCodeImageUrl: null, expiresAt: null, testPaymentUrl };
  const payment = {
    orderId: 'o1',
    status: 'Pending',
    instructions: { clientSecret: null, pix },
  } as OrderPayment;
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PaymentActionPanel payment={payment} />
    </QueryClientProvider>,
  );
};

describe('<PaymentActionPanel /> com Pix', () => {
  beforeAll(async () => {
    // o jsdom não tem ResizeObserver, usado pelo texto com reticências do antd
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    await i18n.changeLanguage('pt-BR');
  });
  afterAll(() => vi.unstubAllGlobals());

  it('em modo teste, abre a página do Stripe em outra aba', () => {
    renderPix('https://payments.stripe.com/pix/test');
    const link = screen.getByRole('link', { name: /Simular pagamento Pix/ });
    expect(link).toHaveAttribute('href', 'https://payments.stripe.com/pix/test');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('sem o link de teste, não mostra o botão', () => {
    renderPix(null);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByText(/app do seu banco/)).toBeInTheDocument();
  });
});
