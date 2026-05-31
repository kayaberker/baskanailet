import { jest } from '@jest/globals';

const mockGetUser = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockSingle = jest.fn();

jest.unstable_mockModule('../../src/config/supabase.js', () => ({
  default: {
    auth: { getUser: mockGetUser },
    from: jest.fn(() => ({
      select: mockSelect.mockReturnThis(),
      eq: mockEq.mockReturnThis(),
      single: mockSingle,
    })),
  },
}));

const { requireModeratorOrAdmin, requireAdminRole } = await import('../../src/middleware/adminAuth.js');

function makeRequest(token) {
  return { headers: { authorization: token ? `Bearer ${token}` : undefined } };
}
function makeReply() {
  const r = { _code: null, _body: null };
  r.code = (c) => { r._code = c; return r; };
  r.send = (b) => { r._body = b; return r; };
  return r;
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('requireAdminRole — missing token → 401', async () => {
  const req = makeRequest(null);
  const reply = makeReply();
  await requireAdminRole(req, reply);
  expect(reply._code).toBe(401);
});

test('requireAdminRole — invalid JWT → 401', async () => {
  mockGetUser.mockResolvedValue({ data: { user: null }, error: new Error('bad') });
  const req = makeRequest('bad-token');
  const reply = makeReply();
  await requireAdminRole(req, reply);
  expect(reply._code).toBe(401);
});

test('requireAdminRole — user not in DB → 401', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  mockSingle.mockResolvedValue({ data: null, error: new Error('not found') });
  const req = makeRequest('valid-token');
  const reply = makeReply();
  await requireAdminRole(req, reply);
  expect(reply._code).toBe(401);
});

test('requireAdminRole — citizen role → 403', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  mockSingle.mockResolvedValue({ data: { id: 'u1', role: 'citizen' }, error: null });
  const req = makeRequest('citizen-token');
  const reply = makeReply();
  await requireAdminRole(req, reply);
  expect(reply._code).toBe(403);
});

test('requireAdminRole — moderator role → 403', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  mockSingle.mockResolvedValue({ data: { id: 'u1', role: 'moderator' }, error: null });
  const req = makeRequest('mod-token');
  const reply = makeReply();
  await requireAdminRole(req, reply);
  expect(reply._code).toBe(403);
});

test('requireAdminRole — admin role → sets req.adminUser', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  mockSingle.mockResolvedValue({ data: { id: 'u1', role: 'admin' }, error: null });
  const req = makeRequest('admin-token');
  const reply = makeReply();
  await requireAdminRole(req, reply);
  expect(reply._code).toBeNull();
  expect(req.adminUser).toEqual({ id: 'u1', role: 'admin' });
});

test('requireModeratorOrAdmin — moderator role → sets req.adminUser', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  mockSingle.mockResolvedValue({ data: { id: 'u1', role: 'moderator' }, error: null });
  const req = makeRequest('mod-token');
  const reply = makeReply();
  await requireModeratorOrAdmin(req, reply);
  expect(reply._code).toBeNull();
  expect(req.adminUser).toEqual({ id: 'u1', role: 'moderator' });
});

test('requireModeratorOrAdmin — citizen role → 403', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } }, error: null });
  mockSingle.mockResolvedValue({ data: { id: 'u1', role: 'citizen' }, error: null });
  const req = makeRequest('citizen-token');
  const reply = makeReply();
  await requireModeratorOrAdmin(req, reply);
  expect(reply._code).toBe(403);
});
