# Baskanailet Backend Foundation — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Baskanailet'in tüm backend altyapısını kurmak: Supabase veritabanı şeması, Node.js (Fastify) API, içerik filtresi, oyunlaştırma motoru, moderasyon, mükerrer kayıt engelleme, ilçe karnesi, sosyal medya paylaşım verisi ve pozitif bildirim endpointleri.

**Architecture:** Supabase PostgreSQL veritabanı üzerinde Node.js Fastify API çalışır. Supabase doğrudan SMS auth ve dosya depolama için kullanılır; iş mantığı (oyunlaştırma, filtre, moderasyon) Fastify servislerinde yaşar. Her servis izole, tek sorumluluk prensibiyle yazılır.

**Tech Stack:** Node.js 20, Fastify 4, Supabase (PostgreSQL + Auth + Storage), Jest (test), Supabase CLI (migrasyon), Netgsm (SMS), dotenv

---

## Dosya Yapısı

```
baskanailet/
├── packages/
│   ├── api/
│   │   ├── src/
│   │   │   ├── server.js              # Fastify instance, plugin kayıtları
│   │   │   ├── config/
│   │   │   │   └── supabase.js        # Supabase client singleton
│   │   │   ├── plugins/
│   │   │   │   └── authenticate.js    # JWT doğrulama hook'u
│   │   │   ├── routes/
│   │   │   │   ├── reports.js         # POST/GET /reports + /map + /share-data
│   │   │   │   ├── supports.js        # POST /reports/:id/support
│   │   │   │   ├── moderation.js      # GET/POST /moderation/*
│   │   │   │   ├── leaderboard.js     # GET /leaderboard
│   │   │   │   ├── scorecards.js      # GET /scorecards (ilçe karnesi)
│   │   │   │   └── profile.js         # GET /profile/me
│   │   │   └── services/
│   │   │       ├── filter.js          # İki katmanlı içerik filtresi
│   │   │       ├── gamification.js    # Puan hesaplama + seviye belirleme
│   │   │       ├── badges.js          # Rozet tetikleyici motoru
│   │   │       ├── incidents.js       # Mükerrer kayıt gruplama (konum bazlı)
│   │   │       └── sms.js             # Netgsm SMS gönderici
│   │   ├── tests/
│   │   │   ├── filter.test.js
│   │   │   ├── gamification.test.js
│   │   │   ├── badges.test.js
│   │   │   ├── incidents.test.js
│   │   │   ├── reports.test.js
│   │   │   ├── supports.test.js
│   │   │   ├── moderation.test.js
│   │   │   ├── leaderboard.test.js
│   │   │   └── scorecards.test.js
│   │   ├── package.json
│   │   ├── jest.config.js
│   │   └── .env.example
│   └── db/
│       └── migrations/
│           ├── 001_initial_schema.sql
│           └── 002_seed_data.sql
├── .gitignore
└── package.json                       # Monorepo root
```

---

## Task 1: Proje İskeletini Kur

**Files:**
- Create: `package.json` (root)
- Create: `packages/api/package.json`
- Create: `packages/api/jest.config.js`
- Create: `packages/api/.env.example`
- Create: `.gitignore`

- [ ] **Adım 1: Root package.json yaz**

```json
{
  "name": "baskanailet",
  "private": true,
  "workspaces": ["packages/*"],
  "scripts": {
    "test": "jest --passWithNoTests",
    "dev:api": "npm run dev --workspace=packages/api"
  }
}
```

- [ ] **Adım 2: API package.json yaz**

```json
{
  "name": "@baskanailet/api",
  "version": "1.0.0",
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "test": "node --experimental-vm-modules ../../node_modules/.bin/jest"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "fastify": "^4.28.0",
    "dotenv": "^16.4.0"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  }
}
```

- [ ] **Adım 3: jest.config.js yaz**

```js
export default {
  transform: {},
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
};
```

- [ ] **Adım 4: .env.example yaz**

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NETGSM_USERNAME=your-netgsm-username
NETGSM_PASSWORD=your-netgsm-password
NETGSM_HEADER=BASKANAILET
PORT=3000
```

- [ ] **Adım 5: .gitignore yaz**

```
node_modules/
.env
.env.local
dist/
.superpowers/
```

- [ ] **Adım 6: Bağımlılıkları kur**

```bash
npm install
```

Beklenen: `node_modules/` oluşur, hata yok.

- [ ] **Adım 7: Commit**

```bash
git init
git add package.json packages/api/package.json packages/api/jest.config.js packages/api/.env.example .gitignore
git commit -m "chore: monorepo iskeletini kur"
```

---

## Task 2: Supabase Veritabanı Şeması

**Files:**
- Create: `packages/db/migrations/001_initial_schema.sql`
- Create: `packages/db/migrations/002_seed_data.sql`

- [ ] **Adım 1: 001_initial_schema.sql yaz**

```sql
-- Şehirler
CREATE TABLE cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  is_active boolean NOT NULL DEFAULT false
);

-- İlçeler
CREATE TABLE districts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES cities(id),
  name varchar(100) NOT NULL
);

-- Kategoriler
CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  icon varchar(10) NOT NULL,
  color varchar(7) NOT NULL
);

-- Rozetler
CREATE TABLE badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  description varchar(255) NOT NULL,
  icon varchar(10) NOT NULL,
  trigger_type varchar(20) NOT NULL CHECK (trigger_type IN ('action','count','region','impact')),
  trigger_value jsonb NOT NULL
);

-- Kullanıcılar
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone varchar(20) NOT NULL UNIQUE,
  display_name varchar(100),
  city_id uuid REFERENCES cities(id),
  points integer NOT NULL DEFAULT 0,
  level integer NOT NULL DEFAULT 1,
  is_banned boolean NOT NULL DEFAULT false,
  tc_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Olaylar (Mükerrer gruplama)
CREATE TABLE incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES cities(id),
  category_id uuid NOT NULL REFERENCES categories(id),
  title varchar(200) NOT NULL,
  representative_report_id uuid, -- ilk bildirimi gösterir
  report_count integer NOT NULL DEFAULT 1,
  lat decimal(9,6) NOT NULL,
  lng decimal(9,6) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- Bildirimler
CREATE TABLE reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  category_id uuid NOT NULL REFERENCES categories(id),
  city_id uuid NOT NULL REFERENCES cities(id),
  district_id uuid REFERENCES districts(id),
  incident_id uuid REFERENCES incidents(id),
  report_type varchar(20) NOT NULL DEFAULT 'complaint'
    CHECK (report_type IN ('complaint','thanks')),
  title varchar(200) NOT NULL,
  description text,
  photo_url varchar(500),
  lat decimal(9,6) NOT NULL,
  lng decimal(9,6) NOT NULL,
  address_text varchar(300),
  status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','resolved')),
  support_count integer NOT NULL DEFAULT 0,
  rejected_reason varchar(200),
  moderated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

-- Destekler
CREATE TABLE report_supports (
  user_id uuid NOT NULL REFERENCES users(id),
  report_id uuid NOT NULL REFERENCES reports(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, report_id)
);

-- Puan Kayıtları
CREATE TABLE point_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  amount integer NOT NULL,
  reason varchar(30) NOT NULL
    CHECK (reason IN ('report_sent','approved','support','invite','daily_streak','rejected')),
  report_id uuid REFERENCES reports(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Kullanıcı Rozetleri
CREATE TABLE user_badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  badge_id uuid NOT NULL REFERENCES badges(id),
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_id)
);

-- Filtre Kayıtları
CREATE TABLE filter_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  content text NOT NULL,
  filter_type varchar(20) NOT NULL CHECK (filter_type IN ('hard_block','soft_warn')),
  matched_words text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Destek sayısını atomik artıran fonksiyon
CREATE OR REPLACE FUNCTION increment_support_count(report_id uuid)
RETURNS void AS $$
  UPDATE reports SET support_count = support_count + 1 WHERE id = report_id;
$$ LANGUAGE sql;

-- İndeksler (performans)
CREATE INDEX idx_reports_city_status ON reports(city_id, status);
CREATE INDEX idx_reports_lat_lng ON reports(lat, lng);
CREATE INDEX idx_point_logs_user ON point_logs(user_id, created_at DESC);
CREATE INDEX idx_reports_user ON reports(user_id, created_at DESC);
CREATE INDEX idx_incidents_city_status ON incidents(city_id, status);
CREATE INDEX idx_incidents_location ON incidents(lat, lng);
```

- [ ] **Adım 2: 002_seed_data.sql yaz**

```sql
-- Pilot şehirler
INSERT INTO cities (name, is_active) VALUES
  ('Adana', true),
  ('Mersin', true),
  ('Osmaniye', true);

-- Kategoriler
INSERT INTO categories (name, icon, color) VALUES
  ('Altyapı', '🚧', '#E74C3C'),
  ('Elektrik', '💡', '#F39C12'),
  ('Temizlik', '🗑️', '#27AE60'),
  ('Ulaşım', '🚌', '#2980B9'),
  ('Yeşil Alan', '🌳', '#16A085'),
  ('Diğer', '📌', '#95A5A6');

-- Rozetler
INSERT INTO badges (name, description, icon, trigger_type, trigger_value) VALUES
  ('İlk Adım', 'İlk bildirimini yaptın', '🎯', 'count', '{"field":"report_count","value":1}'),
  ('Aktif Üye', '10 bildirim gönderdin', '🔟', 'count', '{"field":"report_count","value":10}'),
  ('Yüz Bildirim', '100 bildirim gönderdin', '💯', 'count', '{"field":"report_count","value":100}'),
  ('Çözüme Ulaştı', 'Bildirimin çözüldü', '✅', 'action', '{"event":"report_resolved"}'),
  ('Trend Sorun', 'Bildirimin 50+ destek aldı', '🔥', 'impact', '{"field":"support_count","value":50}'),
  ('Adana''nın Sesi', 'Adana''da dönemsel en fazla bildirim', '📍', 'region', '{"city":"Adana"}'),
  ('Mersin Bekçisi', 'Mersin''de dönemsel en fazla bildirim', '🌊', 'region', '{"city":"Mersin"}'),
  ('Osmaniye Kartalı', 'Osmaniye''de dönemsel en fazla bildirim', '⛰️', 'region', '{"city":"Osmaniye"}'),
  ('Mahalle Muhafızı', '5 bildirimin mükerrer olarak gruplandı', '🛡️', 'count', '{"field":"incident_contribution_count","value":5}'),
  ('Çevre Dostu', '10 Yeşil Alan bildirimi onaylandı', '🌿', 'count', '{"field":"green_report_count","value":10}'),
  ('Yılın Müfettişi', 'Yıllık en çok onaylanan bildirim', '🔍', 'action', '{"event":"yearly_top_reporter"}'),
  ('Teşekkür Elçisi', '5 teşekkür bildirimi onaylandı', '🙏', 'count', '{"field":"thanks_report_count","value":5}');
```

- [ ] **Adım 3: Supabase CLI ile migrasyonu çalıştır**

```bash
npx supabase db push --db-url "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres" packages/db/migrations/001_initial_schema.sql
npx supabase db push --db-url "postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres" packages/db/migrations/002_seed_data.sql
```

Alternatif: Supabase dashboard → SQL Editor'de dosya içeriklerini çalıştır.

Beklenen: Tablolar ve seed verisi oluştu, hata yok.

- [ ] **Adım 4: Commit**

```bash
git add packages/db/
git commit -m "feat: veritabanı şeması ve seed verisi"
```

---

## Task 3: Supabase Client & Fastify Server Kurulumu

**Files:**
- Create: `packages/api/src/config/supabase.js`
- Create: `packages/api/src/server.js`
- Create: `packages/api/src/plugins/authenticate.js`

- [ ] **Adım 1: .env dosyasını oluştur**

```bash
cp packages/api/.env.example packages/api/.env
# Gerçek değerleri doldur: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, vb.
```

- [ ] **Adım 2: supabase.js yaz**

```js
// packages/api/src/config/supabase.js
import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export default supabase;
```

- [ ] **Adım 3: authenticate.js yaz**

```js
// packages/api/src/plugins/authenticate.js
import supabase from '../config/supabase.js';

export default async function authenticate(request, reply) {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return reply.code(401).send({ error: 'Token gerekli' });
  }
  const token = auth.slice(7);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return reply.code(401).send({ error: 'Geçersiz token' });
  }
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', data.user.id)
    .single();
  if (!user) return reply.code(401).send({ error: 'Kullanıcı bulunamadı' });
  if (user.is_banned) return reply.code(403).send({ error: 'Hesap askıya alındı' });
  request.user = user;
}
```

- [ ] **Adım 4: server.js yaz**

```js
// packages/api/src/server.js
import 'dotenv/config';
import Fastify from 'fastify';
import reportsRoute from './routes/reports.js';
import supportsRoute from './routes/supports.js';
import moderationRoute from './routes/moderation.js';
import leaderboardRoute from './routes/leaderboard.js';

const server = Fastify({ logger: true });

server.get('/health', async () => ({ status: 'ok' }));

server.register(reportsRoute, { prefix: '/reports' });
server.register(supportsRoute, { prefix: '/reports' });
server.register(moderationRoute, { prefix: '/moderation' });
server.register(leaderboardRoute, { prefix: '/leaderboard' });

const start = async () => {
  await server.listen({ port: process.env.PORT || 3000, host: '0.0.0.0' });
};

start();

export default server;
```

- [ ] **Adım 5: Sunucuyu başlat ve health check yap**

```bash
cd packages/api && node src/server.js
# Yeni terminalde:
curl http://localhost:3000/health
```

Beklenen: `{"status":"ok"}`

- [ ] **Adım 6: Commit**

```bash
git add packages/api/src/
git commit -m "feat: Fastify sunucusu ve Supabase client kurulumu"
```

---

## Task 4: İçerik Filtresi Servisi

**Files:**
- Create: `packages/api/src/services/filter.js`
- Create: `packages/api/tests/filter.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/filter.test.js
import { checkContent } from '../src/services/filter.js';

test('temiz metin geçer', () => {
  const result = checkContent('Kaldırım bozulmuş, tamir edilmesi lazım');
  expect(result.blocked).toBe(false);
  expect(result.warned).toBe(false);
});

test('küfür sert blok tetikler', () => {
  const result = checkContent('bu orospu çocukları hiç çalışmıyor');
  expect(result.blocked).toBe(true);
  expect(result.type).toBe('hard_block');
  expect(result.matchedWords.length).toBeGreaterThan(0);
});

test('yıkıcı ifade yumuşak uyarı tetikler', () => {
  const result = checkContent('bunlardan bir halt olmaz, boşuna uğraşıyoruz');
  expect(result.blocked).toBe(false);
  expect(result.warned).toBe(true);
  expect(result.type).toBe('soft_warn');
});

test('siyasi ifade yumuşak uyarı tetikler', () => {
  const result = checkContent('AKP yüzünden her yer mahvoldu');
  expect(result.warned).toBe(true);
  expect(result.type).toBe('soft_warn');
});

test('boş metin geçer', () => {
  const result = checkContent('');
  expect(result.blocked).toBe(false);
  expect(result.warned).toBe(false);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=filter
```

Beklenen: FAIL — "Cannot find module '../src/services/filter.js'"

- [ ] **Adım 3: filter.js servisini yaz**

```js
// packages/api/src/services/filter.js

const HARD_BLOCK_WORDS = [
  'orospu', 'oç', 'piç', 'göt', 'sik', 'amk', 'amına', 'bok',
  'orospu çocuğu', 'ibne', 'kahpe', 'sürtük', 'kaltak',
];

const SOFT_WARN_PHRASES = [
  'bir halt olmaz', 'hiçbir işe yaramaz', 'zaten çalışmıyor',
  'boşuna uğraşıyoruz', 'kimse bakmaz', 'işe yaramaz',
  'bunlar çalışmaz', 'devlet umursamaz', 'belediye umursamaz',
];

const POLITICAL_PATTERNS = [
  /\b(akp|chp|mhp|hdp|deva|iyi parti)\b/i,
  /\b(erdoğan|kılıçdaroğlu|bahçeli)\b/i,
];

export function checkContent(text) {
  if (!text) return { blocked: false, warned: false, matchedWords: [] };

  const lower = text.toLowerCase();
  const matchedHard = HARD_BLOCK_WORDS.filter(w => lower.includes(w));
  if (matchedHard.length > 0) {
    return { blocked: true, warned: false, type: 'hard_block', matchedWords: matchedHard };
  }

  const matchedSoft = SOFT_WARN_PHRASES.filter(p => lower.includes(p));
  const matchedPolitical = POLITICAL_PATTERNS.filter(r => r.test(lower));

  if (matchedSoft.length > 0 || matchedPolitical.length > 0) {
    const matchedWords = [
      ...matchedSoft,
      ...matchedPolitical.map(r => r.source),
    ];
    return { blocked: false, warned: true, type: 'soft_warn', matchedWords };
  }

  return { blocked: false, warned: false, matchedWords: [] };
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=filter
```

Beklenen: PASS — 5 test geçti

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/services/filter.js packages/api/tests/filter.test.js
git commit -m "feat: iki katmanlı içerik filtresi servisi"
```

---

## Task 5: Oyunlaştırma Servisi (Puan + Seviye)

**Files:**
- Create: `packages/api/src/services/gamification.js`
- Create: `packages/api/tests/gamification.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/gamification.test.js
import { calculateLevel, POINT_VALUES, LEVELS } from '../src/services/gamification.js';

test('0 puan seviye 1 verir', () => {
  expect(calculateLevel(0)).toBe(1);
});

test('30 puan seviye 1 verir', () => {
  expect(calculateLevel(30)).toBe(1);
});

test('31 puan seviye 2 verir', () => {
  expect(calculateLevel(31)).toBe(2);
});

test('150 puan seviye 2 verir', () => {
  expect(calculateLevel(150)).toBe(2);
});

test('151 puan seviye 3 verir', () => {
  expect(calculateLevel(151)).toBe(3);
});

test('401 puan seviye 4 verir', () => {
  expect(calculateLevel(401)).toBe(4);
});

test('1001 puan seviye 5 verir', () => {
  expect(calculateLevel(1001)).toBe(5);
});

test('2500 puan seviye 6 verir', () => {
  expect(calculateLevel(2500)).toBe(6);
});

test('puan değerleri doğru tanımlanmış', () => {
  expect(POINT_VALUES.report_sent).toBe(10);
  expect(POINT_VALUES.approved).toBe(15);
  expect(POINT_VALUES.support).toBe(2);
  expect(POINT_VALUES.invite).toBe(20);
  expect(POINT_VALUES.daily_streak).toBe(5);
  expect(POINT_VALUES.rejected).toBe(-5);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=gamification
```

Beklenen: FAIL — "Cannot find module"

- [ ] **Adım 3: gamification.js yaz**

```js
// packages/api/src/services/gamification.js
import supabase from '../config/supabase.js';

export const POINT_VALUES = {
  report_sent: 10,
  approved: 15,
  support: 2,
  invite: 20,
  daily_streak: 5,
  rejected: -5,
};

export const LEVELS = [
  { level: 1, title: 'Vatandaş',          min: 0,    max: 30   },
  { level: 2, title: 'Gözlemci',          min: 31,   max: 150  },
  { level: 3, title: 'Mahalle Bekçisi',   min: 151,  max: 400  },
  { level: 4, title: 'Mahalle Koruyucusu',min: 401,  max: 1000 },
  { level: 5, title: 'Akıl İnsan',        min: 1001, max: 2500 },
  { level: 6, title: 'Şehir Elçisi',      min: 2501, max: Infinity },
];

export function calculateLevel(points) {
  const entry = LEVELS.findLast(l => points >= l.min) ?? LEVELS[0];
  return entry.level;
}

export async function awardPoints(userId, reason, reportId = null) {
  const amount = POINT_VALUES[reason];
  if (amount === undefined) throw new Error(`Bilinmeyen puan sebebi: ${reason}`);

  const { data: user, error } = await supabase
    .from('users')
    .select('points')
    .eq('id', userId)
    .single();
  if (error) throw error;

  const newPoints = Math.max(0, user.points + amount);
  const newLevel = calculateLevel(newPoints);

  await supabase.from('point_logs').insert({
    user_id: userId,
    amount,
    reason,
    report_id: reportId,
  });

  const { data: updated } = await supabase
    .from('users')
    .update({ points: newPoints, level: newLevel })
    .eq('id', userId)
    .select('points, level')
    .single();

  return { points: updated.points, level: updated.level, levelChanged: updated.level !== calculateLevel(user.points) };
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=gamification
```

Beklenen: PASS — 8 test geçti

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/services/gamification.js packages/api/tests/gamification.test.js
git commit -m "feat: oyunlaştırma servisi — puan ve seviye hesaplama"
```

---

## Task 6: Rozet Motoru

**Files:**
- Create: `packages/api/src/services/badges.js`
- Create: `packages/api/tests/badges.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/badges.test.js
import { shouldAwardBadge } from '../src/services/badges.js';

test('ilk bildirimde İlk Adım rozeti verilir', () => {
  const badge = { trigger_type: 'count', trigger_value: { field: 'report_count', value: 1 } };
  expect(shouldAwardBadge(badge, { report_count: 1 })).toBe(true);
});

test('1. bildirimiyle 10-bildirim rozeti verilmez', () => {
  const badge = { trigger_type: 'count', trigger_value: { field: 'report_count', value: 10 } };
  expect(shouldAwardBadge(badge, { report_count: 1 })).toBe(false);
});

test('10. bildirimiyle Aktif Üye rozeti verilir', () => {
  const badge = { trigger_type: 'count', trigger_value: { field: 'report_count', value: 10 } };
  expect(shouldAwardBadge(badge, { report_count: 10 })).toBe(true);
});

test('50 destekli bildirimde Trend Sorun rozeti verilir', () => {
  const badge = { trigger_type: 'impact', trigger_value: { field: 'support_count', value: 50 } };
  expect(shouldAwardBadge(badge, { support_count: 50 })).toBe(true);
});

test('report_resolved eventinde Çözüme Ulaştı rozeti verilir', () => {
  const badge = { trigger_type: 'action', trigger_value: { event: 'report_resolved' } };
  expect(shouldAwardBadge(badge, { event: 'report_resolved' })).toBe(true);
});

test('yanlış event rozet vermez', () => {
  const badge = { trigger_type: 'action', trigger_value: { event: 'report_resolved' } };
  expect(shouldAwardBadge(badge, { event: 'other_event' })).toBe(false);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=badges
```

Beklenen: FAIL

- [ ] **Adım 3: badges.js yaz**

```js
// packages/api/src/services/badges.js
import supabase from '../config/supabase.js';

export function shouldAwardBadge(badge, context) {
  const { trigger_type, trigger_value } = badge;

  if (trigger_type === 'count' || trigger_type === 'impact') {
    return context[trigger_value.field] >= trigger_value.value;
  }
  if (trigger_type === 'action') {
    return context.event === trigger_value.event;
  }
  return false;
}

export async function checkAndAwardBadges(userId, context) {
  const { data: allBadges } = await supabase.from('badges').select('*');
  const { data: earned } = await supabase
    .from('user_badges')
    .select('badge_id')
    .eq('user_id', userId);

  const earnedIds = new Set((earned || []).map(b => b.badge_id));
  const newBadges = [];

  for (const badge of (allBadges || [])) {
    if (earnedIds.has(badge.id)) continue;
    if (shouldAwardBadge(badge, context)) {
      await supabase.from('user_badges').insert({ user_id: userId, badge_id: badge.id });
      newBadges.push(badge);
    }
  }

  return newBadges;
}

export async function buildBadgeContext(userId, extraContext = {}) {
  const { count: reportCount } = await supabase
    .from('reports')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'approved');

  return { report_count: reportCount || 0, ...extraContext };
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=badges
```

Beklenen: PASS — 6 test geçti

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/services/badges.js packages/api/tests/badges.test.js
git commit -m "feat: rozet motoru servisi"
```

---

## Task 7: SMS Servisi

**Files:**
- Create: `packages/api/src/services/sms.js`

- [ ] **Adım 1: sms.js yaz**

```js
// packages/api/src/services/sms.js
export async function sendSms(phone, message) {
  const params = new URLSearchParams({
    usercode: process.env.NETGSM_USERNAME,
    password: process.env.NETGSM_PASSWORD,
    gsmno: phone.replace(/\D/g, ''),
    message,
    msgheader: process.env.NETGSM_HEADER,
    dil: 'TR',
  });

  const res = await fetch(
    `https://api.netgsm.com.tr/sms/send/get/?${params}`
  );
  const text = await res.text();

  if (!text.startsWith('00') && !text.startsWith('01')) {
    throw new Error(`Netgsm hatası: ${text}`);
  }
  return true;
}

export function rejectionMessage(reason) {
  return `Baskanailet: Bildiriminiz "${reason}" gerekçesiyle yayınlanamadı. Lütfen uygun içerikle tekrar deneyin.`;
}

export function approvalMessage() {
  return `Baskanailet: Bildiriminiz onaylandı ve haritada yayınlandı. Katkınız için teşekkürler!`;
}
```

- [ ] **Adım 2: Commit**

```bash
git add packages/api/src/services/sms.js
git commit -m "feat: Netgsm SMS servisi"
```

---

## Task 8: Reports API

**Files:**
- Create: `packages/api/src/routes/reports.js`
- Create: `packages/api/tests/reports.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/reports.test.js
import Fastify from 'fastify';
import reportsRoute from '../src/routes/reports.js';

// Supabase'i mock'la — unit test, gerçek DB'ye bağlanma
jest.mock('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
    })),
    storage: { from: jest.fn(() => ({ upload: jest.fn().mockResolvedValue({ data: { path: 'test.jpg' }, error: null }) })) },
  },
}));

const buildApp = () => {
  const app = Fastify();
  app.addHook('preHandler', async (req) => {
    req.user = { id: 'user-1', city_id: 'city-1', is_banned: false };
  });
  app.register(reportsRoute, { prefix: '/reports' });
  return app;
};

test('GET /reports 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports?city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('POST /reports fotoğraf olmadan 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'POST',
    url: '/reports',
    payload: { title: 'Test', category_id: 'cat-1', lat: 37.0, lng: 35.3 },
  });
  expect(res.statusCode).toBe(400);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=reports
```

Beklenen: FAIL

- [ ] **Adım 3: reports.js route'unu yaz**

```js
// packages/api/src/routes/reports.js
import supabase from '../config/supabase.js';
import authenticate from '../plugins/authenticate.js';
import { checkContent } from '../services/filter.js';
import { awardPoints } from '../services/gamification.js';
import { checkAndAwardBadges, buildBadgeContext } from '../services/badges.js';

export default async function reportsRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { city_id, category_id, page = 0 } = req.query;
    let query = supabase
      .from('reports')
      .select('*, users(display_name,level), categories(name,icon,color), cities(name)')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .range(page * 20, page * 20 + 19);

    if (city_id) query = query.eq('city_id', city_id);
    if (category_id) query = query.eq('category_id', category_id);

    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });

  fastify.post('/', { preHandler: authenticate }, async (req, reply) => {
    const { title, description, category_id, lat, lng, address_text, district_id, photo_base64 } = req.body || {};

    if (!photo_base64) return reply.code(400).send({ error: 'Fotoğraf zorunlu' });
    if (!title || !category_id || lat == null || lng == null) {
      return reply.code(400).send({ error: 'Başlık, kategori ve konum zorunlu' });
    }

    if (description) {
      const filter = checkContent(description);
      if (filter.blocked) {
        await supabase.from('filter_logs').insert({
          user_id: req.user.id, content: description,
          filter_type: 'hard_block', matched_words: filter.matchedWords,
        });
        return reply.code(422).send({ error: 'İçerik uygunsuz ifadeler içeriyor', matchedWords: filter.matchedWords });
      }
      if (filter.warned) {
        await supabase.from('filter_logs').insert({
          user_id: req.user.id, content: description,
          filter_type: 'soft_warn', matched_words: filter.matchedWords,
        });
      }
    }

    const photoBuffer = Buffer.from(photo_base64, 'base64');
    const photoPath = `reports/${req.user.id}/${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(photoPath, photoBuffer, { contentType: 'image/jpeg' });
    if (uploadError) return reply.code(500).send({ error: 'Fotoğraf yüklenemedi' });

    const { data: publicUrlData } = supabase.storage.from('photos').getPublicUrl(photoPath);

    const filterResult = description ? checkContent(description) : { warned: false };

    const { data: report, error } = await supabase
      .from('reports')
      .insert({
        user_id: req.user.id,
        category_id,
        city_id: req.user.city_id,
        district_id: district_id || null,
        title,
        description: description || null,
        photo_url: publicUrlData.publicUrl,
        lat,
        lng,
        address_text: address_text || null,
        status: filterResult.warned ? 'pending' : 'pending',
      })
      .select()
      .single();
    if (error) return reply.code(500).send({ error: error.message });

    await awardPoints(req.user.id, 'report_sent', report.id);
    const context = await buildBadgeContext(req.user.id);
    const newBadges = await checkAndAwardBadges(req.user.id, context);

    return reply.code(201).send({ report, newBadges, softWarn: filterResult.warned });
  });
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=reports
```

Beklenen: PASS

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/routes/reports.js packages/api/tests/reports.test.js
git commit -m "feat: reports CRUD endpoint — filtre + puan + rozet entegrasyonu"
```

---

## Task 9: Supports (Destek) API

**Files:**
- Create: `packages/api/src/routes/supports.js`
- Create: `packages/api/tests/supports.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/supports.test.js
import Fastify from 'fastify';
import supportsRoute from '../src/routes/supports.js';

const mockInsert = jest.fn();
const mockSelect = jest.fn();

jest.mock('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn((table) => ({
      insert: mockInsert.mockResolvedValue({ data: {}, error: null }),
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: { support_count: 5 }, error: null }),
      update: jest.fn().mockReturnThis(),
    })),
  },
}));

jest.mock('../src/services/gamification.js', () => ({
  awardPoints: jest.fn().mockResolvedValue({}),
}));

const buildApp = () => {
  const app = Fastify();
  app.addHook('preHandler', async (req) => {
    req.user = { id: 'user-1' };
  });
  app.register(supportsRoute, { prefix: '/reports' });
  return app;
};

test('POST /reports/:id/support 200 döner', async () => {
  const app = buildApp();
  mockInsert.mockResolvedValueOnce({ data: {}, error: null });
  const res = await app.inject({ method: 'POST', url: '/reports/report-1/support' });
  expect(res.statusCode).toBe(200);
});

test('zaten destek verilmişse 409 döner', async () => {
  const app = buildApp();
  mockInsert.mockResolvedValueOnce({ data: null, error: { code: '23505' } });
  const res = await app.inject({ method: 'POST', url: '/reports/report-1/support' });
  expect(res.statusCode).toBe(409);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=supports
```

Beklenen: FAIL

- [ ] **Adım 3: supports.js route'unu yaz**

```js
// packages/api/src/routes/supports.js
import supabase from '../config/supabase.js';
import authenticate from '../plugins/authenticate.js';
import { awardPoints } from '../services/gamification.js';

export default async function supportsRoute(fastify) {
  fastify.post('/:id/support', { preHandler: authenticate }, async (req, reply) => {
    const { id: reportId } = req.params;

    const { error } = await supabase
      .from('report_supports')
      .insert({ user_id: req.user.id, report_id: reportId });

    if (error?.code === '23505') {
      return reply.code(409).send({ error: 'Zaten destek verdiniz' });
    }
    if (error) return reply.code(500).send({ error: error.message });

    // support_count'u PostgreSQL ile atomik artır
    await supabase.rpc('increment_support_count', { report_id: reportId });
    const { data: report } = await supabase
      .from('reports')
      .select('support_count')
      .eq('id', reportId)
      .single();

    await awardPoints(req.user.id, 'support', reportId);

    return reply.send({ success: true, supportCount: report?.support_count });
  });
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=supports
```

Beklenen: PASS

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/routes/supports.js packages/api/tests/supports.test.js
git commit -m "feat: destek (support) endpoint — duplicate koruması"
```

---

## Task 10: Moderasyon API

**Files:**
- Create: `packages/api/src/routes/moderation.js`
- Create: `packages/api/tests/moderation.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/moderation.test.js
import Fastify from 'fastify';
import moderationRoute from '../src/routes/moderation.js';

const mockUpdate = jest.fn();
const mockFrom = jest.fn(() => ({
  select: jest.fn().mockReturnThis(),
  update: mockUpdate.mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  order: jest.fn().mockReturnThis(),
  range: jest.fn().mockResolvedValue({ data: [], error: null }),
  single: jest.fn().mockResolvedValue({ data: { id: 'r1', user_id: 'u1', status: 'pending' }, error: null }),
}));

jest.mock('../src/config/supabase.js', () => ({ default: { from: mockFrom } }));
jest.mock('../src/services/gamification.js', () => ({ awardPoints: jest.fn() }));
jest.mock('../src/services/sms.js', () => ({ sendSms: jest.fn(), approvalMessage: jest.fn(() => 'onay'), rejectionMessage: jest.fn(() => 'red') }));
jest.mock('../src/services/badges.js', () => ({ checkAndAwardBadges: jest.fn().mockResolvedValue([]), buildBadgeContext: jest.fn().mockResolvedValue({}) }));

const buildApp = (role = 'moderator') => {
  const app = Fastify();
  app.addHook('preHandler', async (req) => {
    req.user = { id: 'mod-1', role };
  });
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
  const res = await app.inject({
    method: 'POST', url: '/moderation/r1/reject',
    payload: {},
  });
  expect(res.statusCode).toBe(400);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=moderation
```

Beklenen: FAIL

- [ ] **Adım 3: moderation.js route'unu yaz**

```js
// packages/api/src/routes/moderation.js
import supabase from '../config/supabase.js';
import authenticate from '../plugins/authenticate.js';
import { awardPoints } from '../services/gamification.js';
import { sendSms, approvalMessage, rejectionMessage } from '../services/sms.js';
import { checkAndAwardBadges, buildBadgeContext } from '../services/badges.js';

export default async function moderationRoute(fastify) {
  fastify.get('/queue', { preHandler: authenticate }, async (req, reply) => {
    const { page = 0 } = req.query;
    const { data, error } = await supabase
      .from('reports')
      .select('*, users(display_name,phone,level,points), categories(name,icon)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .range(page * 20, page * 20 + 19);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });

  fastify.post('/:id/approve', { preHandler: authenticate }, async (req, reply) => {
    const { id } = req.params;

    const { data: report } = await supabase
      .from('reports').select('*, users(phone)').eq('id', id).single();
    if (!report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    await supabase.from('reports')
      .update({ status: 'approved', moderated_by: req.user.id }).eq('id', id);

    await awardPoints(report.user_id, 'approved', id);
    const context = await buildBadgeContext(report.user_id);
    const newBadges = await checkAndAwardBadges(report.user_id, context);

    await sendSms(report.users.phone, approvalMessage()).catch(() => null);

    return reply.send({ success: true, newBadges });
  });

  fastify.post('/:id/reject', { preHandler: authenticate }, async (req, reply) => {
    const { id } = req.params;
    const { reason } = req.body || {};
    if (!reason) return reply.code(400).send({ error: 'Red gerekçesi zorunlu' });

    const { data: report } = await supabase
      .from('reports').select('*, users(phone)').eq('id', id).single();
    if (!report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    await supabase.from('reports').update({
      status: 'rejected', rejected_reason: reason, moderated_by: req.user.id,
    }).eq('id', id);

    await awardPoints(report.user_id, 'rejected', id);
    await sendSms(report.users.phone, rejectionMessage(reason)).catch(() => null);

    return reply.send({ success: true });
  });

  fastify.post('/:id/resolve', { preHandler: authenticate }, async (req, reply) => {
    const { id } = req.params;

    const { data: report } = await supabase
      .from('reports').select('user_id').eq('id', id).single();
    if (!report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    await supabase.from('reports')
      .update({ status: 'resolved', moderated_by: req.user.id }).eq('id', id);

    const context = await buildBadgeContext(report.user_id, { event: 'report_resolved' });
    const newBadges = await checkAndAwardBadges(report.user_id, context);

    return reply.send({ success: true, newBadges });
  });
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=moderation
```

Beklenen: PASS

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/routes/moderation.js packages/api/tests/moderation.test.js
git commit -m "feat: moderasyon API — onay/red/çözüm endpointleri"
```

---

## Task 11: Liderlik Tablosu API

**Files:**
- Create: `packages/api/src/routes/leaderboard.js`
- Create: `packages/api/tests/leaderboard.test.js`

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/leaderboard.test.js
import Fastify from 'fastify';
import leaderboardRoute from '../src/routes/leaderboard.js';

jest.mock('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  },
}));

const buildApp = () => {
  const app = Fastify();
  app.addHook('preHandler', async (req) => { req.user = { id: 'u1' }; });
  app.register(leaderboardRoute, { prefix: '/leaderboard' });
  return app;
};

test('GET /leaderboard 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/leaderboard?period=weekly&city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('geçersiz period 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/leaderboard?period=invalid' });
  expect(res.statusCode).toBe(400);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=leaderboard
```

Beklenen: FAIL

- [ ] **Adım 3: leaderboard.js route'unu yaz**

```js
// packages/api/src/routes/leaderboard.js
import supabase from '../config/supabase.js';
import authenticate from '../plugins/authenticate.js';

const PERIODS = { weekly: 7, monthly: 30, alltime: null };

export default async function leaderboardRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { period = 'weekly', city_id } = req.query;

    if (!PERIODS.hasOwnProperty(period)) {
      return reply.code(400).send({ error: 'Geçerli period: weekly, monthly, alltime' });
    }

    let query = supabase
      .from('users')
      .select('id, display_name, points, level, city_id, cities(name)')
      .order('points', { ascending: false })
      .limit(50);

    if (city_id) query = query.eq('city_id', city_id);

    if (PERIODS[period]) {
      const since = new Date();
      since.setDate(since.getDate() - PERIODS[period]);
      query = query.gte('created_at', since.toISOString());
    }

    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=leaderboard
```

Beklenen: PASS

- [ ] **Adım 5: Tüm testleri çalıştır**

```bash
cd packages/api && npm test
```

Beklenen: Tüm testler PASS — en az 25 test

- [ ] **Adım 6: Commit**

```bash
git add packages/api/src/routes/leaderboard.js packages/api/tests/leaderboard.test.js
git commit -m "feat: liderlik tablosu API — haftalık/aylık/tüm zamanlar"
```

---

## Task 12: Kullanıcı Profil API

**Files:**
- Create: `packages/api/src/routes/profile.js`
- Modify: `packages/api/src/server.js` (route kaydı)

- [ ] **Adım 1: profile.js route'unu yaz**

```js
// packages/api/src/routes/profile.js
import supabase from '../config/supabase.js';
import authenticate from '../plugins/authenticate.js';

export default async function profileRoute(fastify) {
  fastify.get('/me', { preHandler: authenticate }, async (req, reply) => {
    const userId = req.user.id;

    const [{ data: user }, { data: badges }, { data: reports }] = await Promise.all([
      supabase.from('users').select('*, cities(name)').eq('id', userId).single(),
      supabase.from('user_badges').select('*, badges(*)').eq('user_id', userId),
      supabase.from('reports')
        .select('id, title, status, created_at, support_count, categories(icon)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    return reply.send({ user, badges: badges || [], reports: reports || [] });
  });
}
```

- [ ] **Adım 2: server.js'e route kaydını ekle**

```js
// server.js içine ekle:
import profileRoute from './routes/profile.js';
// ...
server.register(profileRoute, { prefix: '/profile' });
```

- [ ] **Adım 3: Commit**

```bash
git add packages/api/src/routes/profile.js packages/api/src/server.js
git commit -m "feat: kullanıcı profil endpoint — puan, rozet, bildirim geçmi��i"
```

---

## Task 13: Map Endpoint & Son Entegrasyon Testi

**Files:**
- Modify: `packages/api/src/routes/reports.js` (harita endpoint ekle)

- [ ] **Adım 1: GET /reports/map endpoint'ini reports.js'e ekle**

```js
// packages/api/src/routes/reports.js içine fastify.get('/map', ...) ekle
fastify.get('/map', { preHandler: authenticate }, async (req, reply) => {
  const { city_id, category_id } = req.query;
  if (!city_id) return reply.code(400).send({ error: 'city_id zorunlu' });

  let query = supabase
    .from('reports')
    .select('id, lat, lng, title, status, categories(icon, color)')
    .eq('status', 'approved')
    .eq('city_id', city_id);

  if (category_id) query = query.eq('category_id', category_id);

  const { data, error } = await query;
  if (error) return reply.code(500).send({ error: error.message });
  return reply.send(data);
});
```

- [ ] **Adım 2: Sunucuyu başlat ve tüm endpointleri manuel test et**

```bash
cd packages/api && node src/server.js
```

```bash
# Health check
curl http://localhost:3000/health

# Tüm testler
npm test
```

Beklenen: Tüm testler PASS, health check `{"status":"ok"}`

- [ ] **Adım 3: Son commit**

```bash
git add packages/api/src/routes/reports.js
git commit -m "feat: harita endpoint + backend foundation tamamlandı"
```

---

---

## Task 14: Mükerrer Kayıt Engelleme (Incidents Servisi)

**Files:**
- Create: `packages/api/src/services/incidents.js`
- Create: `packages/api/tests/incidents.test.js`
- Modify: `packages/api/src/routes/reports.js` (POST'a incident kontrolü ekle)

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/incidents.test.js
import { findNearbyIncident, DUPLICATE_RADIUS_METERS } from '../src/services/incidents.js';

test('50m mesafe eşik değeri doğru tanımlanmış', () => {
  expect(DUPLICATE_RADIUS_METERS).toBe(50);
});

test('aynı konum + kategori eşleşme döner (Haversine)', () => {
  // İstanbul Taksim: 41.0369, 28.9850
  // 30m uzakta bir nokta: yaklaşık 41.0372, 28.9850
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'open' }
  ];
  const result = findNearbyIncident(existingIncidents, 41.0372, 28.9850, 'cat-1');
  expect(result).not.toBeNull();
  expect(result.id).toBe('inc-1');
});

test('farklı kategori eşleşmez', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'open' }
  ];
  const result = findNearbyIncident(existingIncidents, 41.0369, 28.9850, 'cat-2');
  expect(result).toBeNull();
});

test('100m uzakta eşleşmez', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'open' }
  ];
  // 100m kuzey: yaklaşık 41.0378
  const result = findNearbyIncident(existingIncidents, 41.0378, 28.9850, 'cat-1');
  expect(result).toBeNull();
});

test('resolved incident eşleşmez', () => {
  const existingIncidents = [
    { id: 'inc-1', lat: 41.0369, lng: 28.9850, category_id: 'cat-1', status: 'resolved' }
  ];
  const result = findNearbyIncident(existingIncidents, 41.0369, 28.9850, 'cat-1');
  expect(result).toBeNull();
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=incidents
```

Beklenen: FAIL

- [ ] **Adım 3: incidents.js yaz**

```js
// packages/api/src/services/incidents.js
import supabase from '../config/supabase.js';

export const DUPLICATE_RADIUS_METERS = 50;

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearbyIncident(incidents, lat, lng, categoryId) {
  return incidents.find(inc =>
    inc.status === 'open' &&
    inc.category_id === categoryId &&
    haversineMeters(inc.lat, inc.lng, lat, lng) <= DUPLICATE_RADIUS_METERS
  ) ?? null;
}

export async function findOrCreateIncident({ cityId, categoryId, lat, lng, title, reportId }) {
  // 50m yarıçapta aynı kategoride açık olay var mı?
  const { data: nearby } = await supabase
    .from('incidents')
    .select('*')
    .eq('city_id', cityId)
    .eq('category_id', categoryId)
    .eq('status', 'open');

  const existing = findNearbyIncident(nearby || [], lat, lng, categoryId);

  if (existing) {
    await supabase
      .from('incidents')
      .update({ report_count: existing.report_count + 1 })
      .eq('id', existing.id);
    return { incident: existing, isNew: false };
  }

  const { data: incident } = await supabase
    .from('incidents')
    .insert({
      city_id: cityId,
      category_id: categoryId,
      title,
      representative_report_id: reportId,
      lat,
      lng,
    })
    .select()
    .single();

  return { incident, isNew: true };
}
```

- [ ] **Adım 4: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=incidents
```

Beklenen: PASS — 5 test

- [ ] **Adım 5: reports.js POST handler'ına incident kontrolü ekle**

`POST /reports` handler'ında, report insert'ten sonra şunu ekle:

```js
// report oluşturulduktan sonra incident bul veya oluştur
const { incident } = await findOrCreateIncident({
  cityId: req.user.city_id,
  categoryId: category_id,
  lat,
  lng,
  title,
  reportId: report.id,
});

// report'u incident'a bağla
await supabase
  .from('reports')
  .update({ incident_id: incident.id })
  .eq('id', report.id);
```

Import ekle: `import { findOrCreateIncident } from '../services/incidents.js';`

- [ ] **Adım 6: Commit**

```bash
git add packages/api/src/services/incidents.js packages/api/tests/incidents.test.js packages/api/src/routes/reports.js
git commit -m "feat: mükerrer kayıt engelleme — konum bazlı incident gruplama"
```

---

## Task 15: İlçe/Mahalle Karnesi (Scorecard) API

**Files:**
- Create: `packages/api/src/routes/scorecards.js`
- Create: `packages/api/tests/scorecards.test.js`
- Modify: `packages/api/src/server.js` (route kaydı)

- [ ] **Adım 1: Önce testi yaz**

```js
// packages/api/tests/scorecards.test.js
import Fastify from 'fastify';
import scorecardsRoute from '../src/routes/scorecards.js';

jest.mock('../src/config/supabase.js', () => ({
  default: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      not: jest.fn().mockReturnThis(),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
    rpc: jest.fn().mockResolvedValue({ data: [], error: null }),
  },
}));

const buildApp = () => {
  const app = Fastify();
  app.addHook('preHandler', async (req) => { req.user = { id: 'u1' }; });
  app.register(scorecardsRoute, { prefix: '/scorecards' });
  return app;
};

test('GET /scorecards?city_id=... 200 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/scorecards?city_id=city-1' });
  expect(res.statusCode).toBe(200);
});

test('city_id olmadan 400 döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/scorecards' });
  expect(res.statusCode).toBe(400);
});
```

- [ ] **Adım 2: Testi çalıştır — başarısız olduğunu doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=scorecards
```

Beklenen: FAIL

- [ ] **Adım 3: scorecards.js route'unu yaz**

```js
// packages/api/src/routes/scorecards.js
import supabase from '../config/supabase.js';
import authenticate from '../plugins/authenticate.js';

export default async function scorecardsRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { city_id } = req.query;
    if (!city_id) return reply.code(400).send({ error: 'city_id zorunlu' });

    // İlçe başına: toplam şikayet, çözülen, ortalama çözüm süresi
    const { data, error } = await supabase.rpc('get_district_scorecards', { p_city_id: city_id });
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });
}
```

- [ ] **Adım 4: PostgreSQL fonksiyonunu migrasyona ekle**

`packages/db/migrations/001_initial_schema.sql` sonuna ekle (veya Supabase SQL Editor'de çalıştır):

```sql
CREATE OR REPLACE FUNCTION get_district_scorecards(p_city_id uuid)
RETURNS TABLE (
  district_id uuid,
  district_name varchar,
  total_reports bigint,
  resolved_count bigint,
  resolution_rate numeric,
  avg_days_to_resolve numeric
) AS $$
  SELECT
    d.id AS district_id,
    d.name AS district_name,
    COUNT(r.id) FILTER (WHERE r.status IN ('approved','resolved') AND r.report_type = 'complaint') AS total_reports,
    COUNT(r.id) FILTER (WHERE r.status = 'resolved') AS resolved_count,
    ROUND(
      COUNT(r.id) FILTER (WHERE r.status = 'resolved') * 100.0
      / NULLIF(COUNT(r.id) FILTER (WHERE r.status IN ('approved','resolved') AND r.report_type = 'complaint'), 0),
      1
    ) AS resolution_rate,
    ROUND(AVG(
      EXTRACT(EPOCH FROM (r.resolved_at - r.created_at)) / 86400.0
    ) FILTER (WHERE r.resolved_at IS NOT NULL), 1) AS avg_days_to_resolve
  FROM districts d
  LEFT JOIN reports r ON r.district_id = d.id
  WHERE d.city_id = p_city_id
  GROUP BY d.id, d.name
  ORDER BY resolution_rate DESC NULLS LAST;
$$ LANGUAGE sql;
```

- [ ] **Adım 5: server.js'e route kaydını ekle**

```js
import scorecardsRoute from './routes/scorecards.js';
server.register(scorecardsRoute, { prefix: '/scorecards' });
```

- [ ] **Adım 6: Testi çalıştır — geçtiğini doğrula**

```bash
cd packages/api && npm test -- --testPathPattern=scorecards
```

Beklenen: PASS

- [ ] **Adım 7: Commit**

```bash
git add packages/api/src/routes/scorecards.js packages/api/tests/scorecards.test.js packages/api/src/server.js
git commit -m "feat: ilçe karnesi API — çözüm oranı ve hız sıralaması"
```

---

## Task 16: Sosyal Medya Paylaşım Verisi Endpoint'i

**Files:**
- Modify: `packages/api/src/routes/reports.js` (share-data endpoint ekle)

- [ ] **Adım 1: GET /reports/:id/share-data endpoint'ini reports.js'e ekle**

```js
fastify.get('/:id/share-data', { preHandler: authenticate }, async (req, reply) => {
  const { id } = req.params;

  const { data: report, error } = await supabase
    .from('reports')
    .select('title, photo_url, address_text, created_at, categories(name), cities(name), incidents(report_count)')
    .eq('id', id)
    .eq('status', 'approved')
    .single();

  if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

  const daysSince = Math.floor(
    (Date.now() - new Date(report.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  return reply.send({
    title: report.title,
    photo_url: report.photo_url,
    location_text: report.address_text,
    days_count: daysSince,
    category_name: report.categories?.name,
    city_name: report.cities?.name,
    total_reporters: report.incidents?.report_count ?? 1,
  });
});
```

- [ ] **Adım 2: Manuel test**

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/reports/<id>/share-data
```

Beklenen: `{ title, photo_url, location_text, days_count, category_name, city_name, total_reporters }`

- [ ] **Adım 3: Commit**

```bash
git add packages/api/src/routes/reports.js
git commit -m "feat: sosyal medya paylaşım verisi endpoint"
```

---

## Task 17: Pozitif Bildirim (Teşekkür) Desteği

**Files:**
- Modify: `packages/api/src/routes/reports.js` (report_type desteği)
- Modify: `packages/api/src/routes/moderation.js` (teşekkür kuyruğu)

- [ ] **Adım 1: reports.js POST handler'ına report_type ekle**

`POST /reports` body'sine `report_type` alanını ekle:

```js
const { title, description, category_id, lat, lng, address_text, district_id, photo_base64, report_type = 'complaint' } = req.body || {};

if (!['complaint', 'thanks'].includes(report_type)) {
  return reply.code(400).send({ error: 'report_type complaint veya thanks olmalı' });
}
```

Report insert'e ekle:
```js
report_type,
```

Teşekkür bildirimleri için incident gruplama yapma (sadece şikayetler gruplanır):
```js
if (report_type === 'complaint') {
  const { incident } = await findOrCreateIncident({ ... });
  await supabase.from('reports').update({ incident_id: incident.id }).eq('id', report.id);
}
```

- [ ] **Adım 2: GET /reports akışında report_type filtresi ekle**

```js
// GET / handler'ında
const { city_id, category_id, page = 0, report_type } = req.query;
if (report_type) query = query.eq('report_type', report_type);
```

- [ ] **Adım 3: Moderasyon kuyruğunda teşekkür bildirimlerini ayırt et**

`GET /moderation/queue` response'una `report_type` alanı dahil edilmeli — mevcut select sorgusuna `report_type` zaten `reports.*` kapsamında. Ek değişiklik yok.

- [ ] **Adım 4: Tüm testleri çalıştır**

```bash
cd packages/api && npm test
```

Beklenen: Tüm testler PASS

- [ ] **Adım 5: Commit**

```bash
git add packages/api/src/routes/reports.js packages/api/src/routes/moderation.js
git commit -m "feat: pozitif bildirim (teşekkür) desteği"
```

---

## Özet

Backend foundation tamamlandığında şunlar hazır:
- Supabase PostgreSQL şeması (11 tablo + 2 fonksiyon, indeksler, seed data)
- Node.js Fastify API (8 route, 5 servis)
- İki katmanlı içerik filtresi (hard_block + soft_warn)
- Oyunlaştırma motoru (puan + seviye hesaplama)
- Rozet motoru (12 rozet, 4 trigger tipi)
- Moderasyon endpointleri (onay / red / çözüm)
- Mükerrer kayıt engelleme (konum bazlı incident gruplama)
- İlçe karnesi API (çözüm oranı + hız sıralaması)
- Sosyal medya paylaşım verisi endpoint'i
- Pozitif bildirim (teşekkür) desteği
- Profil API (puan + rozet + geçmiş)
- Liderlik tablosu (haftalık/aylık/tüm zamanlar)
- SMS bildirimi (Netgsm)
- 35+ unit test

**Sonraki:** Plan 2 (Mobil App) veya Plan 3 (Admin Paneli)
