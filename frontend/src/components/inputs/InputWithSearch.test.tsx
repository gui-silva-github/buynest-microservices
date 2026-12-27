import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InputWithSearch, type SearchPage } from './InputWithSearch';

const page = (ids: number[], hasMore: boolean): SearchPage<number> => ({
  options: ids.map((id) => ({ value: `p${id}`, label: `Produto ${id}`, data: id })),
  hasMore,
});

const scrollToEnd = () => fireEvent.scroll(document.querySelector('.ant-select-dropdown-list-holder')!);
const labels = () => [...document.querySelectorAll('.ant-select-item-option-content')].map((e) => e.textContent);

describe('<InputWithSearch />', () => {
  beforeAll(() =>
    // o jsdom não implementa; a lista do Select usa para medir as linhas
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    ),
  );
  afterAll(() => vi.unstubAllGlobals());

  it('ao rolar até o fim traz a próxima página, sem repetir itens, e para na última', async () => {
    const fetchOptions = vi.fn((_: string, n: number) => Promise.resolve(n === 1 ? page([1, 2], true) : page([2, 3], false)));
    const onSelectOption = vi.fn();
    render(<InputWithSearch fetchOptions={fetchOptions} onSelectOption={onSelectOption} />);
    await userEvent.click(screen.getByRole('combobox'));
    await waitFor(() => expect(labels()).toEqual(['Produto 1', 'Produto 2']));

    scrollToEnd();
    scrollToEnd();
    await waitFor(() => expect(labels()).toEqual(['Produto 1', 'Produto 2', 'Produto 3']));
    scrollToEnd();
    expect(fetchOptions.mock.calls).toEqual([['', 1], ['', 2]]);

    await userEvent.click(screen.getByText('Produto 3'));
    expect(onSelectOption).toHaveBeenCalledWith(expect.objectContaining({ value: 'p3', data: 3 }));
  });

  it('o "x" limpa o campo, e escolher o mesmo item de novo avisa outra vez', async () => {
    const onSelectOption = vi.fn();
    render(<InputWithSearch fetchOptions={() => Promise.resolve(page([1], false))} onSelectOption={onSelectOption} />);
    const choose = async () => {
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.click(await screen.findByText('Produto 1', { selector: '.ant-select-item-option-content' }));
    };

    await choose();
    await choose();
    expect(onSelectOption).toHaveBeenCalledTimes(2);

    await userEvent.click(document.querySelector('.ant-select-clear')!);
    await waitFor(() => expect(document.querySelector('.ant-select-clear')).not.toBeInTheDocument());
    expect(onSelectOption).toHaveBeenCalledTimes(2);
  });

  it('se a próxima página falha, mantém a lista e tenta de novo na próxima rolagem', async () => {
    const fetchOptions = vi
      .fn<(term: string, n: number) => Promise<SearchPage<number>>>()
      .mockResolvedValueOnce(page([1], true))
      .mockRejectedValueOnce(new Error('rede'))
      .mockResolvedValueOnce(page([2], false));
    render(<InputWithSearch fetchOptions={fetchOptions} onSelectOption={vi.fn()} />);
    await userEvent.click(screen.getByRole('combobox'));
    await waitFor(() => expect(labels()).toEqual(['Produto 1']));

    scrollToEnd();
    await waitFor(() => expect(fetchOptions).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(labels()).toEqual(['Produto 1']));
    scrollToEnd();
    await waitFor(() => expect(labels()).toEqual(['Produto 1', 'Produto 2']));
  });
});
