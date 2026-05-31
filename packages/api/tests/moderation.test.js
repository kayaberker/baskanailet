import { jest } from '@jest/globals';

const mockUpdate = jest.fn();
const mockSingle = jest.fn();
const mockRangeResolve = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      update: mockUpdate.mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: mockRangeResolve.mockResolvedValue({ data: [], error: null }),
      single: mockSingle.mockResolvedValue({ data: { id: 'r1', user_id: 'u1', status: 'pending', users: { phone: '05551234567' } }, error: null }),
    })),
  },
}));

jest.unstable_mockModule('../src/plugins/authenticate.js', () => ({
  default: async (req) => { req.user = { id: 'mod-1' }; },
}));

jest.unstable_mockModule('../src/services/gamification.js', () => ({
  awardPoints: jest.fn().mockResolvedValue({}),
}));

jest.unstable_mockModule('../src/services/sms.js', () => ({
  sendSms: jest.fn().mockResolvedValue(true),
  approvalMessage: jest.fn(() => 'onay'),
  rejectionMessage: jest.fn(() => 'red'),
}));

jest.unstable_mockModule('../src/services/badges.js', () => ({
  checkAndAwardBadges: jest.fn().mockResolvedValue([]),
  buildBadgeContext: jest.fn().mockResolvedValue({}),
}));

const { default: Fastify } = await import('fastify');
const { default: moderationRoute } = await import('../src/routes/moderation.js');

const buildApp = () => {
  const app = Fastify();
  app.register(moderationRoute, { prefix: '/moderation' });
  return app;
};

test('GET /moderation/queue 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/moderation/queue' });
  expect(res.statusCode).toBe(200);
});

test('POST /moderation/:id/approve 200 döner', async () => {
  mockUpdate.mockReturnThis();
  const app = buildApp();
  const res = await app.inject({ method: 'POST', url: '/moderation/r1/approve' });
  expect(res.statusCode).toBe(200);
});

test('POST /moderation/:id/reject sebep olmadan 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'POST', url: '/moderation/r1/reject', payload: {} });
  expect(res.statusCode).toBe(400);
});
