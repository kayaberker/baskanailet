import { jest } from '@jest/globals';

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
    rpc: jest.fn().mockResolvedValue({ data: [], error: null }),
  },
}));

jest.unstable_mockModule('../src/plugins/authenticate.js', () => ({
  default: async (req) => { req.user = { id: 'u1' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: scorecardsRoute } = await import('../src/routes/scorecards.js');

const buildApp = () => {
  const app = Fastify();
  app.register(scorecardsRoute, { prefix: '/scorecards' });
  return app;
};

test('GET /scorecards?city_id=... 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/scorecards?city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('city_id olmadan 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/scorecards' });
  expect(res.statusCode).toBe(400);
});
