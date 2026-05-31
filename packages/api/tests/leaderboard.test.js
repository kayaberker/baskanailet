import { jest } from '@jest/globals';

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

jest.unstable_mockModule('../src/plugins/authenticate.js', () => ({
  default: async (req) => { req.user = { id: 'u1' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: leaderboardRoute } = await import('../src/routes/leaderboard.js');

const buildApp = () => {
  const app = Fastify();
  app.register(leaderboardRoute, { prefix: '/leaderboard' });
  return app;
};

test('GET /leaderboard 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/leaderboard?period=weekly&city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('geçersiz period 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/leaderboard?period=invalid' });
  expect(res.statusCode).toBe(400);
});
