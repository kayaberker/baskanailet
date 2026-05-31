import { calculateLevel, POINT_VALUES, LEVELS } from '../src/services/gamification.js';

test('0 puan seviye 1 verir', () => {
  expect(calculateLevel(0)).toBe(1);
});

test('30 puan seviye 1 verir', () => {
  expect(calculateLevel(30)).toBe(1);
});

test('31 puan seviye 2 verir', () => {
  expect(calculateLevel(31)).toBe(2);
});

test('150 puan seviye 2 verir', () => {
  expect(calculateLevel(150)).toBe(2);
});

test('151 puan seviye 3 verir', () => {
  expect(calculateLevel(151)).toBe(3);
});

test('401 puan seviye 4 verir', () => {
  expect(calculateLevel(401)).toBe(4);
});

test('1001 puan seviye 5 verir', () => {
  expect(calculateLevel(1001)).toBe(5);
});

test('2500 puan seviye 6 verir', () => {
  expect(calculateLevel(2500)).toBe(6);
});

test('puan değerleri doğru tanımlanmış', () => {
  expect(POINT_VALUES.report_sent).toBe(10);
  expect(POINT_VALUES.approved).toBe(15);
  expect(POINT_VALUES.support).toBe(2);
  expect(POINT_VALUES.invite).toBe(20);
  expect(POINT_VALUES.daily_streak).toBe(5);
  expect(POINT_VALUES.rejected).toBe(-5);
});
