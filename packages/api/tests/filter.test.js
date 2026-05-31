import { checkContent } from '../src/services/filter.js';

test('temiz metin geçer', () => {
  const result = checkContent('Kaldırım bozulmuş, tamir edilmesi lazım');
  expect(result.blocked).toBe(false);
  expect(result.warned).toBe(false);
  expect(result.matchedWords).toEqual([]);
});

test('küfür sert blok tetikler', () => {
  const result = checkContent('bu orospu çocuğu hiç çalışmıyor');
  expect(result.blocked).toBe(true);
  expect(result.type).toBe('hard_block');
  expect(result.matchedWords.length).toBeGreaterThan(0);
});

test('yıkıcı ifade yumuşak uyarı tetikler', () => {
  const result = checkContent('bunlardan bir halt olmaz, boşuna uğraşıyoruz');
  expect(result.blocked).toBe(false);
  expect(result.warned).toBe(true);
  expect(result.type).toBe('soft_warn');
});

test('siyasi ifade yumuşak uyarı tetikler', () => {
  const result = checkContent('AKP yüzünden her yer mahvoldu');
  expect(result.warned).toBe(true);
  expect(result.type).toBe('soft_warn');
});

test('boş metin geçer', () => {
  const result = checkContent('');
  expect(result.blocked).toBe(false);
  expect(result.warned).toBe(false);
  expect(result.matchedWords).toEqual([]);
});
