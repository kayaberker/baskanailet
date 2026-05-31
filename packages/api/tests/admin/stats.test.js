// packages/api/tests/admin/stats.test.js
import { jest } from '@jest/globals';

const mockRpc = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: mockSelect,
      eq: mockEq,
    })),
    rpc: mockRpc,
  },
}));

jest.unstable_mockModule('../../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminStatsRoute } = await import('../../src/routes/admin/stats.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminStatsRoute, { prefix: '/admin/stats' });
  return app;
}

beforeEach(() => {
  jest.clearAllMocks();
  // Build a thenable chain so both select() and select().eq() resolve with a count
  const resolved = { count: 5, error: null };
  const makeChain = () => {
    const p = Promise.resolve(resolved);
    p.eq = jest.fn(() => makeChain());
    return p;
  };
  mockSelect.mockReturnValue(makeChain());
  mockEq.mockResolvedValue(resolved);
});

test('GET /admin/stats → 200 with counts', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/stats' });
  expect(res.statusCode).toBe(200);
  const body = JSON.parse(res.body);
  expect(body).toHaveProperty('total');
  expect(body).toHaveProperty('pending');
  expect(body).toHaveProperty('approved');
  expect(body).toHaveProperty('rejected');
});

test('GET /admin/stats/trend → 200', async () => {
  mockRpc.mockResolvedValue({ data: [{ date: '2026-05-01', count: 3 }], error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/stats/trend' });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body)).toHaveProperty('data');
});

test('GET /admin/stats/categories → 200', async () => {
  mockRpc.mockResolvedValue({ data: [{ category_id: 'c1', category_name: 'Yol', count: 5 }], error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/stats/categories' });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body)).toHaveProperty('data');
});
