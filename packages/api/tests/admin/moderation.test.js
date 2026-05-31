import { jest } from '@jest/globals';

const mockSingle = jest.fn();
const mockUpdate = jest.fn();
const mockRange = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: mockSelect.mockReturnThis(),
      update: mockUpdate.mockReturnThis(),
      eq: mockEq.mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: mockRange.mockResolvedValue({ data: [], error: null }),
      single: mockSingle,
    })),
  },
}));

jest.unstable_mockModule('../../src/middleware/adminAuth.js', () => ({
  requireModeratorOrAdmin: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

jest.unstable_mockModule('../../src/services/gamification.js', () => ({
  awardPoints: jest.fn().mockResolvedValue({}),
}));

jest.unstable_mockModule('../../src/services/sms.js', () => ({
  sendSms: jest.fn().mockResolvedValue(true),
  approvalMessage: jest.fn(() => 'onay'),
  rejectionMessage: jest.fn(() => 'red'),
}));

jest.unstable_mockModule('../../src/services/badges.js', () => ({
  checkAndAwardBadges: jest.fn().mockResolvedValue([]),
  buildBadgeContext: jest.fn().mockResolvedValue({}),
}));

const { default: Fastify } = await import('fastify');
const { default: adminModerationRoute } = await import('../../src/routes/admin/moderation.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminModerationRoute, { prefix: '/admin/moderation' });
  return app;
}

const mockReport = {
  id: 'r1', user_id: 'u1', status: 'pending', has_soft_warn: false,
  users: { phone: '05551234567' },
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSingle.mockResolvedValue({ data: mockReport, error: null });
  mockUpdate.mockReturnThis();
});

test('GET /admin/moderation → 200 with data', async () => {
  mockRange.mockResolvedValue({ data: [mockReport], error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/moderation' });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body)).toHaveProperty('data');
});

test('GET /admin/moderation?city_id= → 200', async () => {
  mockRange.mockResolvedValue({ data: [], error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/moderation?city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/moderation/:id/approve → 200', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'PATCH', url: '/admin/moderation/r1/approve' });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body).success).toBe(true);
});

test('PATCH /admin/moderation/:id/approve — report not found → 404', async () => {
  mockSingle.mockResolvedValue({ data: null, error: null });
  const app = buildApp();
  const res = await app.inject({ method: 'PATCH', url: '/admin/moderation/bad-id/approve' });
  expect(res.statusCode).toBe(404);
});

test('PATCH /admin/moderation/:id/reject — no reason → 400', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/moderation/r1/reject',
    payload: {},
  });
  expect(res.statusCode).toBe(400);
});

test('PATCH /admin/moderation/:id/reject — with reason → 200', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/moderation/r1/reject',
    payload: { reason: 'spam' },
  });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/moderation/:id/resolve → 200', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'PATCH', url: '/admin/moderation/r1/resolve' });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/moderation/:id/edit — no soft_warn → 400', async () => {
  mockSingle.mockResolvedValue({ data: { ...mockReport, has_soft_warn: false }, error: null });
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/moderation/r1/edit',
    payload: { description: 'new text' },
  });
  expect(res.statusCode).toBe(400);
});

test('PATCH /admin/moderation/:id/edit — soft_warn report → 200', async () => {
  mockSingle.mockResolvedValue({ data: { ...mockReport, has_soft_warn: true }, error: null });
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/admin/moderation/r1/edit',
    payload: { description: 'edited text' },
  });
  expect(res.statusCode).toBe(200);
});
