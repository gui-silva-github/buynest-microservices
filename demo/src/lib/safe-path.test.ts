import { safePath } from './safe-path';

describe('safePath', () => {
  it.each(['/', '/orders', '/orders/1?tab=a'])('aceita o caminho interno %s', (path) => {
    expect(safePath(path)).toBe(path);
  });

  it.each([undefined, '', 'orders', 'https://site.example', '//site.example', '/\\site.example', '/\t/site.example', ['/a', '/b']])(
    'troca %j pelo início',
    (path) => {
      expect(safePath(path)).toBe('/');
    },
  );
});
