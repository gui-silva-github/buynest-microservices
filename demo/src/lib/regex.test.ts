import { EMAIL_REGEX, SKU_REGEX, STRONG_PASSWORD_REGEX } from './regex';

describe('regex', () => {
  it('SKU aceita letras, números e hífen', () => {
    expect(SKU_REGEX.test('NB-ASUS-001')).toBe(true);
    expect(SKU_REGEX.test('NB 001')).toBe(false);
    expect(SKU_REGEX.test('NB_001')).toBe(false);
  });

  it('valida e-mail', () => {
    expect(EMAIL_REGEX.test('admin@arcturus.dev')).toBe(true);
    expect(EMAIL_REGEX.test('admin@arcturus')).toBe(false);
  });

  it('senha forte exige maiúscula, número e 8+ caracteres', () => {
    expect(STRONG_PASSWORD_REGEX.test('Admin@12345')).toBe(true);
    expect(STRONG_PASSWORD_REGEX.test('admin12345')).toBe(false);
  });
});