import { jest } from '@jest/globals';
import { createOtp, clearStore } from '../src/lib/otp-store.js';

const mockUser = { id: 'google-uid', user_metadata: {}, app_metadata: { provider: 'google' } };

const makeMockFrom = () => ({
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  single: jest.fn().mockResolvedValue({ data: null, error: null }),
  upsert: jest.fn().mockResolvedValue({ error: null }),
});

const mockSupabase = {
  auth: {
    getUser: jest.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    admin: { updateUserById: jest.fn().mockResolvedValue({ error: null }) },
  },
  from: jest.fn().mockImplementation(makeMockFrom),
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ default: mockSupabase }));

const { default: Fastify } = await import('fastify');
const { default: authRoute } = await import('../src/routes/auth.js');

function buildApp() {
  const app = Fastify();
  app.register(authRoute);
  return app;
}

beforeEach(() => {
  clearStore();
  jest.clearAllMocks();
  mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
  mockSupabase.from.mockImplementation(makeMockFrom);
});

test('başarılı telefon bağlama 200 döner', async () => {
  const phone = '+905551234591';
  const { code } = createOtp(phone);
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(200);
  const body = JSON.parse(res.body);
  expect(body.success).toBe(true);
  expect(typeof body.token).toBe('string');
  expect(body.token.length).toBeGreaterThan(0);
});

test('yanlış OTP ile 400 döner', async () => {
  createOtp('+905551234592');
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone: '+905551234592', code: '000000' },
  });
  expect(res.statusCode).toBe(400);
});

test('Authorization header olmadan 401 döner', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    payload: { phone: '+905551234593', code: '123456' },
  });
  expect(res.statusCode).toBe(401);
});

test('geçersiz Supabase token ile 401 döner', async () => {
  const phone = '+905551234594';
  const { code } = createOtp(phone);
  mockSupabase.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: new Error('invalid') });
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer bad-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(401);
});

test('başka hesapta kayıtlı numara ile 409 döner', async () => {
  const phone = '+905551234595';
  const { code } = createOtp(phone);
  mockSupabase.from.mockImplementation(() => ({
    ...makeMockFrom(),
    single: jest.fn().mockResolvedValue({ data: { id: 'other-user-id' }, error: null }),
  }));
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(409);
});

test('zaten farklı numara bağlı kullanıcıda 409 döner', async () => {
  const phone = '+905551234596';
  const { code } = createOtp(phone);
  // First .from('users') call (select by phone for conflict) returns null — no other user owns this number
  // Second .from('users') call (select by id for existing user) returns user with a different phone
  let callCount = 0;
  mockSupabase.from.mockImplementation(() => {
    callCount++;
    if (callCount === 1) {
      // Check if phone belongs to another user — it doesn't
      return {
        ...makeMockFrom(),
        single: jest.fn().mockResolvedValue({ data: null, error: null }),
      };
    }
    // Check if current user already has a phone — they do, and it's different
    return {
      ...makeMockFrom(),
      single: jest.fn().mockResolvedValue({ data: { phone: '+905559999999' }, error: null }),
    };
  });
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(409);
  const body = JSON.parse(res.body);
  expect(body.error).toBe('Hesaba zaten bir numara bağlı');
});

test('upsert hatası 500 döner', async () => {
  const phone = '+905551234597';
  const { code } = createOtp(phone);
  let callCount = 0;
  mockSupabase.from.mockImplementation(() => {
    callCount++;
    if (callCount <= 2) {
      // conflict check + existing user check — both return null
      return {
        ...makeMockFrom(),
        single: jest.fn().mockResolvedValue({ data: null, error: null }),
      };
    }
    // upsert call returns an error
    return {
      ...makeMockFrom(),
      upsert: jest.fn().mockResolvedValue({ error: new Error('DB error') }),
    };
  });
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(500);
  const body = JSON.parse(res.body);
  expect(body.error).toBe('Telefon kaydedilemedi');
});
