import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { App } from 'antd';
import { RealtimeBridge } from './RealtimeBridge';

type Handler = (payload: { new: object; errors: string[] | null }) => void;

const { handlers, channel, setAuth } = vi.hoisted(() => {
  const handlers: Record<string, unknown> = {};
  const channel = {
    on: vi.fn((_type: string, filter: { table: string }, handler: unknown) => {
      handlers[filter.table] = handler;
      return channel;
    }),
    subscribe: vi.fn(),
  };
  return { handlers, channel, setAuth: vi.fn() };
});

vi.mock('@/lib/supabase/client', () => ({
  supabaseBrowser: () => ({ channel: () => channel, removeChannel: vi.fn(), realtime: { setAuth } }),
}));

const renderBridge = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <App>
        <RealtimeBridge />
      </App>
    </QueryClientProvider>,
  );

const orderUpdated = (row: object, errors: string[] | null = null) =>
  act(async () => (handlers.orders as Handler)({ new: row, errors }));

describe('<RealtimeBridge />', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth.mockResolvedValue(undefined);
  });

  it('não anuncia cancelamento quando o evento chega vazio, sem autorização', async () => {
    renderBridge();
    await orderUpdated({}, ['Error 401: Unauthorized']);
    await orderUpdated({});
    expect(screen.queryByText(/cancelado/)).not.toBeInTheDocument();
  });

  it('anuncia o pedido confirmado e o cancelado', async () => {
    renderBridge();
    await orderUpdated({ id: '1', number: 'PED-1', status: 'Confirmed', cancel_reason: null });
    expect(await screen.findByText('Pedido PED-1 confirmado!')).toBeInTheDocument();
    await orderUpdated({ id: '2', number: 'PED-2', status: 'Cancelled', cancel_reason: 'Cartão recusado.' });
    expect(await screen.findByText('Pedido PED-2 cancelado!')).toBeInTheDocument();
  });

  it('só assina o canal depois que o token está pronto', async () => {
    let ready = () => {};
    setAuth.mockReturnValue(new Promise<void>((resolve) => (ready = resolve)));
    renderBridge();
    expect(channel.subscribe).not.toHaveBeenCalled();
    await act(async () => ready());
    expect(channel.subscribe).toHaveBeenCalledTimes(1);
  });
});
