import { formatText } from './format';

describe('formatText', () => {
  it.each([null, undefined, '', '   '])('mostra "-" quando não há dado (%j)', (value) => {
    expect(formatText(value)).toBe('-');
  });

  it('mantém o texto quando há dado', () => {
    expect(formatText('Compra')).toBe('Compra');
  });
});
