// packages/api/tests/admin/cities.test.js
import { jest } from '@jest/globals';

const mockUpdateEq = jest.fn();

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
      update: jest.fn().mockReturnValue({ eq: mockUpdateEq }),
    })),
  },
}));

jest.unstable_mockModule('../../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminCitiesRoute } = await import('../../src/routes/admin/cities.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminCitiesRoute, { prefix: '/admin/cities' });
  return app;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockUpdateEq.mockResolvedValue({ data: {}, error: null });
});

test('GET /admin/cities → 200', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/cities' });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/cities/:id — is_active → 200', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/cities/city-1',
    payload: { is_active: true },
  });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/cities/:id — missing is_active → 400', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/cities/city-1',
    payload: {},
  });
  expect(res.statusCode).toBe(400);
});
