// packages/api/tests/admin/users.test.js
import { jest } from '@jest/globals';

const mockSingle = jest.fn();
const mockRange = jest.fn();
const mockUpdateEq = jest.fn();

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      ilike: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: mockRange.mockResolvedValue({ data: [], error: null }),
      update: jest.fn().mockReturnValue({ eq: mockUpdateEq }),
      single: mockSingle,
    })),
  },
}));

jest.unstable_mockModule('../../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminUsersRoute } = await import('../../src/routes/admin/users.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminUsersRoute, { prefix: '/admin/users' });
  return app;
}

const mockUser = { id: 'u1', display_name: 'Ali', phone: '05550000000', points: 100, level: 2, is_banned: false, created_at: '2026-01-01', user_badges: [] };

beforeEach(() => {
  jest.clearAllMocks();
  mockSingle.mockResolvedValue({ data: mockUser, error: null });
  mockUpdateEq.mockResolvedValue({ data: mockUser, error: null });
});

test('GET /admin/users → 200', async () => {
  mockRange.mockResolvedValue({ data: [mockUser], error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/users' });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body)).toHaveProperty('data');
});

test('GET /admin/users/:id → 200', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/users/u1' });
  expect(res.statusCode).toBe(200);
});

test('GET /admin/users/:id — not found → 404', async () => {
  mockSingle.mockResolvedValue({ data: null, error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/users/bad-id' });
  expect(res.statusCode).toBe(404);
});

test('GET /admin/users/:id/history → 200', async () => {
  // history endpoint uses single() for user + two count queries
  // mock single for user lookup, range won't be called
  // The count queries use select().eq().eq() — need to resolve with count
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/users/u1/history' });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/users/:id/ban — banned:true → 200', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/users/u1/ban',
    payload: { banned: true },
  });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/users/:id/ban — missing payload → 400', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/users/u1/ban',
    payload: {},
  });
  expect(res.statusCode).toBe(400);
});
