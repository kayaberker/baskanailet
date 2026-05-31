import { jest } from '@jest/globals';

const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    range: jest.fn().mockResolvedValue({ data: [], error: null }),
    single: jest.fn().mockResolvedValue({ data: { id: 'r1', user_id: 'u1', support_count: 0 }, error: null }),
  })),
  storage: {
    from: jest.fn(() => ({
      upload: jest.fn().mockResolvedValue({ data: { path: 'test.jpg' }, error: null }),
      getPublicUrl: jest.fn().mockReturnValue({ data: { publicUrl: 'https://example.com/test.jpg' } }),
    })),
  },
  rpc: jest.fn().mockResolvedValue({ data: null, error: null }),
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ default: mockSupabase }));
jest.unstable_mockModule('../src/services/filter.js', () => ({
  checkContent: jest.fn().mockReturnValue({ blocked: false, warned: false, matchedWords: [] }),
}));
jest.unstable_mockModule('../src/services/gamification.js', () => ({
  awardPoints: jest.fn().mockResolvedValue({ points: 10, level: 1, levelChanged: false }),
}));
jest.unstable_mockModule('../src/services/badges.js', () => ({
  checkAndAwardBadges: jest.fn().mockResolvedValue([]),
  buildBadgeContext: jest.fn().mockResolvedValue({ report_count: 1 }),
}));
jest.unstable_mockModule('../src/services/incidents.js', () => ({
  findOrCreateIncident: jest.fn().mockResolvedValue({ incident: { id: 'inc-1' }, isNew: true }),
}));
jest.unstable_mockModule('../src/plugins/authenticate.js', () => ({
  default: jest.fn(async () => {}),
}));

const { default: Fastify } = await import('fastify');
const { default: reportsRoute } = await import('../src/routes/reports.js');

const buildApp = () => {
  const app = Fastify();
  app.addHook('preHandler', async (req) => {
    req.user = { id: 'user-1', city_id: 'city-1', is_banned: false };
  });
  app.register(reportsRoute, { prefix: '/reports' });
  return app;
};

test('GET /reports 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports?city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('POST /reports fotoğraf olmadan 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'POST',
    url: '/reports',
    payload: { title: 'Test', category_id: 'cat-1', lat: 37.0, lng: 35.3 },
  });
  expect(res.statusCode).toBe(400);
});

test('POST /reports geçerli payload ile 201 döner', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'POST',
    url: '/reports',
    payload: {
      title: 'Test',
      category_id: 'cat-1',
      lat: 37.0,
      lng: 35.3,
      photo_base64: Buffer.from('fake-image').toString('base64'),
    },
  });
  expect(res.statusCode).toBe(201);
});
