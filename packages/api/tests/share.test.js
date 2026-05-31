import { jest } from '@jest/globals';

const reportRow = {
  title: 'Yol çökmesi',
  address_text: 'Atatürk Cad.',
  created_at: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000).toISOString(),
  categories: { name: 'Yol' },
  cities: { name: 'Adana', twitter_handle: null },
  incidents: { report_count: 14 },
};

const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: reportRow, error: null }),
  })),
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ default: mockSupabase }));

jest.unstable_mockModule('../src/lib/card-renderer.js', () => ({
  renderCard: jest.fn().mockResolvedValue(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  ),
}));

const { default: Fastify } = await import('fastify');
const { default: shareRoute } = await import('../src/routes/share.js');

const buildApp = () => {
  const app = Fastify();
  app.register(shareRoute);
  return app;
};

test('GET /r/:id 200 döner ve text/html döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/report-abc' });
  expect(res.statusCode).toBe(200);
  expect(res.headers['content-type']).toMatch(/text\/html/);
});

test('GET /r/:id sayfası og:image içerir', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/report-abc' });
  expect(res.body).toContain('og:image');
});

test('GET /reports/:id/card.png 200 döner ve image/png döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/report-abc/card.png' });
  expect(res.statusCode).toBe(200);
  expect(res.headers['content-type']).toBe('image/png');
});

test('GET /reports/:id/card.png cache-control header içerir', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/report-abc/card.png' });
  expect(res.headers['cache-control']).toContain('max-age=3600');
});

test('rapor yoksa /r/:id 404 döner', async () => {
  mockSupabase.from.mockReturnValueOnce({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
  });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/nonexistent' });
  expect(res.statusCode).toBe(404);
});

test('rapor yoksa /reports/:id/card.png 404 döner', async () => {
  mockSupabase.from.mockReturnValueOnce({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
  });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/nonexistent/card.png' });
  expect(res.statusCode).toBe(404);
});

test('renderCard hatası durumunda /reports/:id/card.png 500 döner', async () => {
  const { renderCard } = await import('../src/lib/card-renderer.js');
  renderCard.mockRejectedValueOnce(new Error('SVG render failed'));
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/report-abc/card.png' });
  expect(res.statusCode).toBe(500);
});

test('GET /r/:id şehir/adres olmadan 200 döner', async () => {
  mockSupabase.from.mockReturnValueOnce({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({
      data: { ...reportRow, cities: null, incidents: null },
      error: null,
    }),
  });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/report-abc' });
  expect(res.statusCode).toBe(200);
});

test('Host header injection /r/:id sayfasında XSS yaratmaz', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'GET',
    url: '/r/report-abc',
    headers: { host: 'localhost:3000</script><script>alert(1)//' },
  });
  expect(res.statusCode).toBe(200);
  expect(res.body).not.toContain('</script><script>');
});
