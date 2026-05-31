import { jest } from '@jest/globals';

jest.unstable_mockModule('node:fs', () => ({
  readFileSync: jest.fn().mockReturnValue(Buffer.alloc(100)),
}));

jest.unstable_mockModule('satori', () => ({
  default: jest.fn().mockResolvedValue('<svg width="1200" height="630"></svg>'),
}));

jest.unstable_mockModule('@resvg/resvg-js', () => ({
  Resvg: jest.fn().mockImplementation(() => ({
    render: jest.fn().mockReturnValue({
      asPng: jest.fn().mockReturnValue(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ),
    }),
  })),
}));

const { truncate, renderCard } = await import('../src/lib/card-renderer.js');

const sampleData = {
  title: 'Yol çökmesi',
  location_text: 'Atatürk Cad.',
  days_count: 23,
  city_name: 'Adana',
  total_reporters: 14,
  twitter_handle: null,
};

test('truncate kısa stringi değiştirmez', () => {
  expect(truncate('kısa', 10)).toBe('kısa');
});

test('truncate uzun stringi kısaltır ve … ekler', () => {
  const result = truncate('abcdefghij', 5);
  expect(result).toBe('abcd…');
  expect(result).toHaveLength(5);
});

test('truncate null/undefined için boş string döner', () => {
  expect(truncate(null, 10)).toBe('');
  expect(truncate(undefined, 10)).toBe('');
});

test('renderCard Buffer döner', async () => {
  const result = await renderCard(sampleData);
  expect(Buffer.isBuffer(result)).toBe(true);
  expect(result.length).toBeGreaterThan(0);
});

test('renderCard days_count=0 ile çalışır', async () => {
  const result = await renderCard({ ...sampleData, days_count: 0 });
  expect(Buffer.isBuffer(result)).toBe(true);
});
