import { jest } from '@jest/globals';

const mockInsert = jest.fn();
const mockRpc = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn((table) => ({
      insert: mockInsert.mockResolvedValue({ data: {}, error: null }),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: { support_count: 6 }, error: null }),
      update: jest.fn().mockReturnThis(),
    })),
    rpc: mockRpc.mockResolvedValue({ data: null, error: null }),
  },
}));

jest.unstable_mockModule('../src/plugins/authenticate.js', () => ({
  default: async (req) => { req.user = { id: 'user-1' }; },
}));

jest.unstable_mockModule('../src/services/gamification.js', () => ({
  awardPoints: jest.fn().mockResolvedValue({}),
}));

const { default: Fastify } = await import('fastify');
const { default: supportsRoute } = await import('../src/routes/supports.js');

const buildApp = () => {
  const app = Fastify();
  app.register(supportsRoute, { prefix: '/reports' });
  return app;
};

test('POST /reports/:id/support 200 döner', async () => {
  mockInsert.mockResolvedValueOnce({ data: {}, error: null });
  mockRpc.mockResolvedValueOnce({ data: null, error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'POST', url: '/reports/report-1/support' });
  expect(res.statusCode).toBe(200);
});

test('zaten destek verilmişse 409 döner', async () => {
  mockInsert.mockResolvedValueOnce({ data: null, error: { code: '23505' } });
  const app = buildApp();
  const res = await app.inject({ method: 'POST', url: '/reports/report-1/support' });
  expect(res.statusCode).toBe(409);
});
