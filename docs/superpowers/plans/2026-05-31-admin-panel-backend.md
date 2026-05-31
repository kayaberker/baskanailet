# Admin Paneli Backend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add admin API endpoints (16 routes) to the existing Fastify backend with JWT-based role authentication.

**Architecture:** New admin routes live under `/admin/*` prefix, each plugin guarded by a Fastify `preHandler` hook that validates the Supabase JWT and checks `users.role`. Migration 003 adds `role` to users and `has_soft_warn` to reports, plus two PostgreSQL helper functions for stats.

**Tech Stack:** Node.js 20 + Fastify 4 + Supabase JS v2 + Jest 29 (ESM)

---

## File Map

**New files:**
- `packages/db/migrations/003_admin_columns.sql` — role column, has_soft_warn, 2 stat functions
- `packages/api/src/middleware/adminAuth.js` — JWT validation + role guards
- `packages/api/src/routes/admin/moderation.js` — queue + approve/reject/resolve/edit
- `packages/api/src/routes/admin/stats.js` — summary counts + trend + categories
- `packages/api/src/routes/admin/users.js` — list + detail + history + ban
- `packages/api/src/routes/admin/filterLogs.js` — filter log listing
- `packages/api/src/routes/admin/cities.js` — city list + toggle
- `packages/api/tests/middleware/adminAuth.test.js`
- `packages/api/tests/admin/moderation.test.js`
- `packages/api/tests/admin/stats.test.js`
- `packages/api/tests/admin/users.test.js`
- `packages/api/tests/admin/filterLogs.test.js`
- `packages/api/tests/admin/cities.test.js`

**Modified files:**
- `packages/api/src/server.js` — register 5 admin route plugins
- `packages/api/src/routes/reports.js` — include `has_soft_warn` in INSERT

---

### Task 1: Migration 003 — role column, has_soft_warn, stat functions

**Files:**
- Create: `packages/db/migrations/003_admin_columns.sql`
- Modify: `packages/api/src/routes/reports.js` (add `has_soft_warn` to INSERT)

- [ ] **Step 1: Write migration file**

```sql
-- packages/db/migrations/003_admin_columns.sql

-- 1. Add role to users
ALTER TABLE users
  ADD COLUMN role TEXT NOT NULL DEFAULT 'citizen'
  CHECK (role IN ('citizen', 'moderator', 'admin'));

-- 2. Add has_soft_warn to reports
ALTER TABLE reports
  ADD COLUMN has_soft_warn BOOLEAN NOT NULL DEFAULT false;

-- 3. Daily trend function
CREATE OR REPLACE FUNCTION get_daily_report_trend(p_city_id uuid, p_days integer)
RETURNS TABLE (date date, count bigint) AS $$
  SELECT
    date_trunc('day', r.created_at)::date AS date,
    COUNT(*) AS count
  FROM reports r
  WHERE r.created_at >= now() - (p_days || ' days')::interval
    AND (p_city_id IS NULL OR r.city_id = p_city_id)
  GROUP BY 1
  ORDER BY 1;
$$ LANGUAGE sql;

-- 4. Category distribution function
CREATE OR REPLACE FUNCTION get_category_distribution(p_city_id uuid)
RETURNS TABLE (category_id uuid, category_name varchar, count bigint) AS $$
  SELECT
    r.category_id,
    c.name AS category_name,
    COUNT(*) AS count
  FROM reports r
  JOIN categories c ON c.id = r.category_id
  WHERE (p_city_id IS NULL OR r.city_id = p_city_id)
  GROUP BY r.category_id, c.name
  ORDER BY count DESC;
$$ LANGUAGE sql;
```

- [ ] **Step 2: Apply migration in Supabase**

Open Supabase Dashboard → SQL Editor → paste the file contents → Run.

- [ ] **Step 3: Add has_soft_warn to reports INSERT**

In `packages/api/src/routes/reports.js`, find the object passed to `.insert([{ ... }])` and add `has_soft_warn: softWarn` to it. `softWarn` is the boolean already tracked earlier in the handler (set to `true` when `checkContent` returns `soft_warn`).

Example — find the insert call and add the field:
```js
const { data: report, error: reportError } = await supabase
  .from('reports')
  .insert([{
    user_id,
    category_id,
    city_id,
    district_id,
    report_type,
    title,
    description,
    photo_url,
    lat,
    lng,
    address_text,
    has_soft_warn: softWarn,   // ← add this line
  }])
  .select()
  .single();
```

- [ ] **Step 4: Commit**

```bash
git add packages/db/migrations/003_admin_columns.sql packages/api/src/routes/reports.js
git commit -m "feat: migration 003 - add users.role, reports.has_soft_warn, stat functions"
```

---

### Task 2: Admin auth middleware

**Files:**
- Create: `packages/api/src/middleware/adminAuth.js`
- Create: `packages/api/tests/middleware/adminAuth.test.js`

- [ ] **Step 1: Write failing tests**

```js
// packages/api/tests/middleware/adminAuth.test.js
import { jest } from '@jest/globals';

const mockGetUser = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();
const mockSingle = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    auth: { getUser: mockGetUser },
    from: jest.fn(() => ({
      select: mockSelect.mockReturnThis(),
      eq: mockEq.mockReturnThis(),
      single: mockSingle,
    })),
  },
}));

const { requireModeratorOrAdmin, requireAdminRole } = await import('../src/middleware/adminAuth.js');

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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/middleware/adminAuth.test.js --no-coverage
```

Expected: FAIL — `Cannot find module '../src/middleware/adminAuth.js'`

- [ ] **Step 3: Implement middleware**

```js
// packages/api/src/middleware/adminAuth.js

async function getAuthedUser(request) {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return { error: 'Missing token', code: 401 };
  }
  const token = auth.slice(7);
  const { default: supabase } = await import('../config/supabase.js');
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return { error: 'Invalid token', code: 401 };

  const { data: dbUser, error: dbError } = await supabase
    .from('users')
    .select('id, role, is_banned')
    .eq('id', user.id)
    .single();

  if (dbError || !dbUser) return { error: 'User not found', code: 401 };
  return { user: dbUser };
}

export async function requireModeratorOrAdmin(request, reply) {
  const result = await getAuthedUser(request);
  if (result.error) return reply.code(result.code).send({ error: result.error });
  if (!['moderator', 'admin'].includes(result.user.role)) {
    return reply.code(403).send({ error: 'Forbidden' });
  }
  request.adminUser = result.user;
}

export async function requireAdminRole(request, reply) {
  const result = await getAuthedUser(request);
  if (result.error) return reply.code(result.code).send({ error: result.error });
  if (result.user.role !== 'admin') {
    return reply.code(403).send({ error: 'Admin access required' });
  }
  request.adminUser = result.user;
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/middleware/adminAuth.test.js --no-coverage
```

Expected: 7 passing

- [ ] **Step 5: Commit**

```bash
git add packages/api/src/middleware/adminAuth.js packages/api/tests/middleware/adminAuth.test.js
git commit -m "feat: admin auth middleware with JWT validation and role guards"
```

---

### Task 3: Admin moderation routes

**Files:**
- Create: `packages/api/src/routes/admin/moderation.js`
- Create: `packages/api/tests/admin/moderation.test.js`

- [ ] **Step 1: Write failing tests**

```js
// packages/api/tests/admin/moderation.test.js
import { jest } from '@jest/globals';

const mockSingle = jest.fn();
const mockUpdate = jest.fn();
const mockRange = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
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

jest.unstable_mockModule('../src/middleware/adminAuth.js', () => ({
  requireModeratorOrAdmin: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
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
const { default: adminModerationRoute } = await import('../src/routes/admin/moderation.js');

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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/moderation.test.js --no-coverage
```

Expected: FAIL — `Cannot find module '../src/routes/admin/moderation.js'`

- [ ] **Step 3: Create directory and implement route**

```bash
mkdir -p packages/api/src/routes/admin
mkdir -p packages/api/tests/admin
mkdir -p packages/api/tests/middleware
```

```js
// packages/api/src/routes/admin/moderation.js
import { requireModeratorOrAdmin } from '../../middleware/adminAuth.js';
import { awardPoints } from '../../services/gamification.js';
import { sendSms, approvalMessage, rejectionMessage } from '../../services/sms.js';
import { checkAndAwardBadges, buildBadgeContext } from '../../services/badges.js';

export default async function adminModerationRoute(fastify) {
  fastify.addHook('preHandler', requireModeratorOrAdmin);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id, page = 0 } = request.query;
    let query = supabase
      .from('reports')
      .select('*, categories(id,name,icon,color), cities(id,name), districts(id,name), users!user_id(id,display_name,phone,points,level)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .range(Number(page) * 20, Number(page) * 20 + 19);
    if (city_id) query = query.eq('city_id', city_id);
    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.patch('/:id/approve', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: report, error } = await supabase
      .from('reports').select('*, users(phone)').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    await supabase.from('reports')
      .update({ status: 'approved', moderated_by: request.adminUser.id }).eq('id', id);
    await awardPoints(report.user_id, 'approved', id);
    const context = await buildBadgeContext(report.user_id);
    const newBadges = await checkAndAwardBadges(report.user_id, context);
    sendSms(report.users.phone, approvalMessage()).catch(() => null);
    return reply.send({ success: true, newBadges });
  });

  fastify.patch('/:id/reject', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { reason } = request.body || {};
    const validReasons = ['irrelevant', 'spam', 'offensive', 'other'];
    if (!reason || !validReasons.includes(reason)) {
      return reply.code(400).send({ error: 'Geçerli bir red gerekçesi zorunlu' });
    }
    const { data: report, error } = await supabase
      .from('reports').select('user_id, users(phone)').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    await supabase.from('reports').update({
      status: 'rejected', rejected_reason: reason, moderated_by: request.adminUser.id,
    }).eq('id', id);
    await awardPoints(report.user_id, 'rejected', id);
    sendSms(report.users.phone, rejectionMessage(reason)).catch(() => null);
    return reply.send({ success: true });
  });

  fastify.patch('/:id/resolve', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: report, error } = await supabase
      .from('reports').select('user_id').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    await supabase.from('reports').update({
      status: 'resolved', resolved_at: new Date().toISOString(), moderated_by: request.adminUser.id,
    }).eq('id', id);
    const context = await buildBadgeContext(report.user_id, { event: 'report_resolved' });
    const newBadges = await checkAndAwardBadges(report.user_id, context);
    return reply.send({ success: true, newBadges });
  });

  fastify.patch('/:id/edit', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { description } = request.body || {};
    if (!description) return reply.code(400).send({ error: 'description zorunlu' });
    const { data: report, error } = await supabase
      .from('reports').select('id, has_soft_warn').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    if (!report.has_soft_warn) return reply.code(400).send({ error: 'Bu bildirim düzenlenemez' });
    await supabase.from('reports').update({ description }).eq('id', id);
    return reply.send({ success: true });
  });
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/moderation.test.js --no-coverage
```

Expected: 9 passing

- [ ] **Step 5: Commit**

```bash
git add packages/api/src/routes/admin/moderation.js packages/api/tests/admin/moderation.test.js
git commit -m "feat: admin moderation routes (queue, approve, reject, resolve, edit)"
```

---

### Task 4: Admin stats routes

**Files:**
- Create: `packages/api/src/routes/admin/stats.js`
- Create: `packages/api/tests/admin/stats.test.js`

- [ ] **Step 1: Write failing tests**

```js
// packages/api/tests/admin/stats.test.js
import { jest } from '@jest/globals';

const mockRpc = jest.fn();
const mockSelect = jest.fn();
const mockEq = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: mockSelect.mockReturnThis(),
      eq: mockEq.mockReturnThis(),
    })),
    rpc: mockRpc,
  },
}));

jest.unstable_mockModule('../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminStatsRoute } = await import('../src/routes/admin/stats.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminStatsRoute, { prefix: '/admin/stats' });
  return app;
}

beforeEach(() => {
  jest.clearAllMocks();
  // count queries — select().eq() chain returns { count: N, error: null }
  mockSelect.mockReturnValue({
    eq: jest.fn().mockResolvedValue({ count: 10, error: null }),
  });
  mockEq.mockResolvedValue({ count: 5, error: null });
});

test('GET /admin/stats → 200 with counts', async () => {
  // Make each chained call resolve with a count
  const chainMock = { eq: jest.fn() };
  chainMock.eq.mockResolvedValue({ count: 5, error: null });
  mockSelect.mockReturnValue(chainMock);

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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/stats.test.js --no-coverage
```

Expected: FAIL — module not found

- [ ] **Step 3: Implement stats route**

```js
// packages/api/src/routes/admin/stats.js
import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminStatsRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id } = request.query;

    const makeCount = (status) => {
      let q = supabase.from('reports').select('*', { count: 'exact', head: true });
      if (city_id) q = q.eq('city_id', city_id);
      if (status) q = q.eq('status', status);
      return q;
    };

    const [
      { count: total, error: e1 },
      { count: pending, error: e2 },
      { count: approved, error: e3 },
      { count: rejected, error: e4 },
    ] = await Promise.all([
      makeCount(), makeCount('pending'), makeCount('approved'), makeCount('rejected'),
    ]);

    if (e1 || e2 || e3 || e4) return reply.code(500).send({ error: 'İstatistik sorgusu başarısız' });
    return reply.send({ total, pending, approved, rejected });
  });

  fastify.get('/trend', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id = null, days = 30 } = request.query;
    const { data, error } = await supabase.rpc('get_daily_report_trend', {
      p_city_id: city_id || null,
      p_days: Number(days),
    });
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.get('/categories', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id = null } = request.query;
    const { data, error } = await supabase.rpc('get_category_distribution', {
      p_city_id: city_id || null,
    });
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/stats.test.js --no-coverage
```

Expected: 3 passing

- [ ] **Step 5: Commit**

```bash
git add packages/api/src/routes/admin/stats.js packages/api/tests/admin/stats.test.js
git commit -m "feat: admin stats routes (summary, trend, categories)"
```

---

### Task 5: Admin users routes

**Files:**
- Create: `packages/api/src/routes/admin/users.js`
- Create: `packages/api/tests/admin/users.test.js`

- [ ] **Step 1: Write failing tests**

```js
// packages/api/tests/admin/users.test.js
import { jest } from '@jest/globals';

const mockSingle = jest.fn();
const mockRange = jest.fn();
const mockUpdate = jest.fn();
const mockIlike = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      ilike: mockIlike.mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: mockRange.mockResolvedValue({ data: [], error: null }),
      update: mockUpdate.mockReturnThis(),
      single: mockSingle,
    })),
  },
}));

jest.unstable_mockModule('../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminUsersRoute } = await import('../src/routes/admin/users.js');

function buildApp() {
  const app = Fastify({ logger: false });
  app.register(adminUsersRoute, { prefix: '/admin/users' });
  return app;
}

const mockUser = { id: 'u1', display_name: 'Ali', phone: '05550000000', points: 100, level: 2, is_banned: false, created_at: '2026-01-01' };

beforeEach(() => {
  jest.clearAllMocks();
  mockSingle.mockResolvedValue({ data: mockUser, error: null });
  mockUpdate.mockReturnThis();
  mockUpdate.mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: mockUser, error: null }) });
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
  mockSingle.mockResolvedValue({
    data: { total_reports: 5, rejected_count: 1, points: 100 }, error: null,
  });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/admin/users/u1/history' });
  expect(res.statusCode).toBe(200);
});

test('PATCH /admin/users/:id/ban — ban:true → 200', async () => {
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
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/users.test.js --no-coverage
```

- [ ] **Step 3: Implement users route**

```js
// packages/api/src/routes/admin/users.js
import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminUsersRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id, search, page = 0, limit = 20 } = request.query;
    const offset = Number(page) * Number(limit);

    let query = supabase
      .from('users')
      .select('id, display_name, phone, points, level, is_banned, city_id, created_at')
      .order('created_at', { ascending: false })
      .range(offset, offset + Number(limit) - 1);

    if (city_id) query = query.eq('city_id', city_id);
    if (search) query = query.ilike('display_name', `%${search}%`);

    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.get('/:id', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: user, error } = await supabase
      .from('users')
      .select('id, display_name, phone, points, level, is_banned, city_id, created_at, user_badges(badges(name,icon,description))')
      .eq('id', id)
      .single();
    if (error || !user) return reply.code(404).send({ error: 'Kullanıcı bulunamadı' });
    return reply.send({ data: user });
  });

  fastify.get('/:id/history', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: user, error } = await supabase
      .from('users')
      .select('points, level')
      .eq('id', id)
      .single();
    if (error || !user) return reply.code(404).send({ error: 'Kullanıcı bulunamadı' });

    const { count: total_reports } = await supabase
      .from('reports').select('*', { count: 'exact', head: true }).eq('user_id', id);
    const { count: rejected_count } = await supabase
      .from('reports').select('*', { count: 'exact', head: true })
      .eq('user_id', id).eq('status', 'rejected');

    return reply.send({ data: { total_reports, rejected_count, points: user.points, level: user.level } });
  });

  fastify.patch('/:id/ban', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { banned } = request.body || {};
    if (typeof banned !== 'boolean') {
      return reply.code(400).send({ error: 'banned (boolean) zorunlu' });
    }
    const { error } = await supabase
      .from('users').update({ is_banned: banned }).eq('id', id);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ success: true });
  });
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/users.test.js --no-coverage
```

Expected: 6 passing

- [ ] **Step 5: Commit**

```bash
git add packages/api/src/routes/admin/users.js packages/api/tests/admin/users.test.js
git commit -m "feat: admin users routes (list, detail, history, ban)"
```

---

### Task 6: Admin filter-logs and cities routes

**Files:**
- Create: `packages/api/src/routes/admin/filterLogs.js`
- Create: `packages/api/src/routes/admin/cities.js`
- Create: `packages/api/tests/admin/filterLogs.test.js`
- Create: `packages/api/tests/admin/cities.test.js`

- [ ] **Step 1: Write failing tests — filterLogs**

```js
// packages/api/tests/admin/filterLogs.test.js
import { jest } from '@jest/globals';

const mockRange = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: mockRange.mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

jest.unstable_mockModule('../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminFilterLogsRoute } = await import('../src/routes/admin/filterLogs.js');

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
```

- [ ] **Step 2: Write failing tests — cities**

```js
// packages/api/tests/admin/cities.test.js
import { jest } from '@jest/globals';

const mockSingle = jest.fn();
const mockUpdateEq = jest.fn();

jest.unstable_mockModule('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnValue({ eq: mockUpdateEq }),
      single: mockSingle,
    })),
  },
}));

jest.unstable_mockModule('../src/middleware/adminAuth.js', () => ({
  requireAdminRole: async (req) => { req.adminUser = { id: 'admin-1', role: 'admin' }; },
}));

const { default: Fastify } = await import('fastify');
const { default: adminCitiesRoute } = await import('../src/routes/admin/cities.js');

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
```

- [ ] **Step 3: Run tests — verify they fail**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/filterLogs.test.js tests/admin/cities.test.js --no-coverage
```

- [ ] **Step 4: Implement filterLogs route**

```js
// packages/api/src/routes/admin/filterLogs.js
import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminFilterLogsRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { type, page = 0, limit = 20 } = request.query;
    const offset = Number(page) * Number(limit);

    let query = supabase
      .from('filter_logs')
      .select('id, user_id, content, filter_type, matched_words, created_at, users(display_name, phone)')
      .order('created_at', { ascending: false })
      .range(offset, offset + Number(limit) - 1);

    if (type && ['hard_block', 'soft_warn'].includes(type)) {
      query = query.eq('filter_type', type);
    }

    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });
}
```

- [ ] **Step 5: Implement cities route**

```js
// packages/api/src/routes/admin/cities.js
import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminCitiesRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { data, error } = await supabase
      .from('cities')
      .select('id, name, is_active')
      .order('name');
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.patch('/:id', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { is_active } = request.body || {};
    if (typeof is_active !== 'boolean') {
      return reply.code(400).send({ error: 'is_active (boolean) zorunlu' });
    }
    const { error } = await supabase
      .from('cities').update({ is_active }).eq('id', id);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ success: true });
  });
}
```

- [ ] **Step 6: Run tests — verify they pass**

```bash
cd packages/api && node --experimental-vm-modules ../../node_modules/.bin/jest tests/admin/filterLogs.test.js tests/admin/cities.test.js --no-coverage
```

Expected: 5 passing total

- [ ] **Step 7: Commit**

```bash
git add packages/api/src/routes/admin/filterLogs.js packages/api/src/routes/admin/cities.js packages/api/tests/admin/filterLogs.test.js packages/api/tests/admin/cities.test.js
git commit -m "feat: admin filter-logs and cities routes"
```

---

### Task 7: Register admin routes in server.js

**Files:**
- Modify: `packages/api/src/server.js`

- [ ] **Step 1: Update server.js**

```js
// packages/api/src/server.js
import 'dotenv/config';
import Fastify from 'fastify';
import reportsRoute from './routes/reports.js';
import supportsRoute from './routes/supports.js';
import moderationRoute from './routes/moderation.js';
import leaderboardRoute from './routes/leaderboard.js';
import profileRoute from './routes/profile.js';
import scorecardsRoute from './routes/scorecards.js';
import adminModerationRoute from './routes/admin/moderation.js';
import adminStatsRoute from './routes/admin/stats.js';
import adminUsersRoute from './routes/admin/users.js';
import adminFilterLogsRoute from './routes/admin/filterLogs.js';
import adminCitiesRoute from './routes/admin/cities.js';

const server = Fastify({ logger: true });

server.get('/health', async () => ({ status: 'ok' }));

server.register(reportsRoute, { prefix: '/reports' });
server.register(supportsRoute, { prefix: '/reports' });
server.register(moderationRoute, { prefix: '/moderation' });
server.register(leaderboardRoute, { prefix: '/leaderboard' });
server.register(profileRoute, { prefix: '/profile' });
server.register(scorecardsRoute, { prefix: '/scorecards' });

server.register(adminModerationRoute, { prefix: '/admin/moderation' });
server.register(adminStatsRoute, { prefix: '/admin/stats' });
server.register(adminUsersRoute, { prefix: '/admin/users' });
server.register(adminFilterLogsRoute, { prefix: '/admin/filter-logs' });
server.register(adminCitiesRoute, { prefix: '/admin/cities' });

const start = async () => {
  try {
    await server.listen({ port: process.env.PORT || 3000, host: '0.0.0.0' });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();

export default server;
```

- [ ] **Step 2: Run all tests**

```bash
npm test --workspace=packages/api
```

Expected: All existing tests + new admin tests pass. No regressions.

- [ ] **Step 3: Smoke test — admin routes return 401 without token**

```bash
node packages/api/src/server.js &
sleep 2
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/admin/moderation
# Expected: 401
curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/admin/stats
# Expected: 401
kill %1
```

- [ ] **Step 4: Commit**

```bash
git add packages/api/src/server.js
git commit -m "feat: register all admin routes under /admin prefix"
```
