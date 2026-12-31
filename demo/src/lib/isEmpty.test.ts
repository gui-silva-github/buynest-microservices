import { compact, emptyToNull, isEmpty } from './isEmpty';

describe('isEmpty', () => {
  it.each(['', '   ', null, undefined, []])('considera %p vazio', (value) => {
    expect(isEmpty(value)).toBe(true);
  });

  it.each(['a', 0, false, [1], {}])('não considera %p vazio', (value) => {
    expect(isEmpty(value)).toBe(false);
  });

  it('emptyToNull converte "" em null e faz trim', () => {
    expect(emptyToNull('  ')).toBeNull();
    expect(emptyToNull('  abc ')).toBe('abc');
  });

  it('compact remove filtros vazios', () => {
    expect(compact({ a: '', b: 1, c: undefined, d: false })).toEqual({ b: 1, d: false });
  });
});