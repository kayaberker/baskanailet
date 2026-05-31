// packages/api/tests/admin/filterLogs.test.js
import { jest } from '@jest/globals';

const mockRange = jest.fn();

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: mockRange.mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

jest.unstable_mockModule('../../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminFilterLogsRoute } = await import('../../src/routes/admin/filterLogs.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminFilterLogsRoute, { prefix: '/admin/filter-logs' });
  return app;
}

test('GET /admin/filter-logs → 200', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/filter-logs' });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body)).toHaveProperty('data');
});

test('GET /admin/filter-logs?type=hard_block → 200', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/filter-logs?type=hard_block' });
  expect(res.statusCode).toBe(200);
});
