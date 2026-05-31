import { jest } from '@jest/globals';

jest.unstable_mockModule('node:fs', () => ({
  readFileSync: jest.fn().mockReturnValue(Buffer.alloc(100)),
  existsSync: jest.fn().mockReturnValue(true),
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

const { truncate, renderCard, buildElement } = await import('../src/lib/card-renderer.js');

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

test('buildElement days_count > 0 için "GÜNDÜR" gösterir', () => {
  const el = buildElement(sampleData);
  const body = el.props.children[1];
  const counter = body.props.children[1];
  expect(counter.props.children).toContain('GÜNDÜR');
  expect(counter.props.children).toContain('23');
});

test('buildElement days_count = 0 için "BUGÜN BİLDİRİLDİ" gösterir', () => {
  const el = buildElement({ ...sampleData, days_count: 0 });
  const body = el.props.children[1];
  const counter = body.props.children[1];
  expect(counter.props.children).toBe('BUGÜN BİLDİRİLDİ');
});

test('buildElement city_name ile başlık birleştirir', () => {
  const el = buildElement(sampleData);
  const body = el.props.children[1];
  const titleEl = body.props.children[0];
  expect(titleEl.props.children).toContain('Adana');
  expect(titleEl.props.children).toContain('Yol çökmesi');
});

test('buildElement twitter_handle null ise footer boş string', () => {
  const el = buildElement({ ...sampleData, twitter_handle: null });
  const footer = el.props.children[2];
  const handleEl = footer.props.children[1];
  expect(handleEl.props.children).toBe('');
});

test('buildElement twitter_handle varsa @ ile gösterir', () => {
  const el = buildElement({ ...sampleData, twitter_handle: 'AdanaBuyuksehir' });
  const footer = el.props.children[2];
  const handleEl = footer.props.children[1];
  expect(handleEl.props.children).toBe('@AdanaBuyuksehir');
});
