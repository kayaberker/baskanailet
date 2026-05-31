# Sosyal Medya Paylaşım Kartı — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Herkese açık `/r/:id` URL'si ve Satori ile üretilmiş PNG kart sistemi; vatandaş tek tıkla WhatsApp/Twitter'da paylaşabilir.

**Architecture:** `packages/api`'ye iki yeni public route eklenir (prefix yok, tam path tanımlanır). `card-renderer.js` Satori + resvg ile PNG üretir. `share.js` her iki route'u handle eder. `server.js`'e kayıt edilir.

**Tech Stack:** Node.js 20 ESM, Fastify 4, satori, @resvg/resvg-js, @fontsource/inter (font dosyası src/assets'e kopyalanır), Jest 29

---

### Task 1: Bağımlılıklar + card-renderer.js

**Files:**
- Modify: `packages/api/package.json`
- Create: `packages/api/scripts/copy-font.mjs`
- Create: `packages/api/src/assets/inter-400.woff` (script çalıştırılınca oluşur, commit edilir)
- Create: `packages/api/tests/card-renderer.test.js`
- Create: `packages/api/src/lib/card-renderer.js`

- [ ] **Step 1: Bağımlılıkları package.json'a ekle**

`packages/api/package.json` dosyasındaki `dependencies` ve `devDependencies` bölümlerini şöyle güncelle:

```json
{
  "name": "@baskanailet/api",
  "version": "1.0.0",
  "type": "module",
  "main": "src/server.js",
  "scripts": {
    "dev": "node --watch src/server.js",
    "start": "node src/server.js",
    "test": "node --experimental-vm-modules ../../node_modules/jest/bin/jest.js",
    "copy-font": "node scripts/copy-font.mjs"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "fastify": "^4.28.0",
    "dotenv": "^16.4.0",
    "satori": "^0.11.0",
    "@resvg/resvg-js": "^2.6.0"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "@fontsource/inter": "^5.0.0"
  }
}
```

- [ ] **Step 2: Bağımlılıkları yükle**

```bash
cd packages/api
npm install
```

Beklenen çıktı: `added N packages` — hata yok.

- [ ] **Step 3: Font kopyalama scriptini oluştur**

`packages/api/scripts/copy-font.mjs` dosyasını oluştur:

```js
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
// packages/api/scripts/ → ../../.. → repo root
const fontSrc = join(__dirname, '../../../node_modules/@fontsource/inter/files/inter-latin-ext-400-normal.woff');
const assetsDir = join(__dirname, '../src/assets');
const fontDest = join(assetsDir, 'inter-400.woff');

if (!existsSync(assetsDir)) mkdirSync(assetsDir, { recursive: true });
writeFileSync(fontDest, readFileSync(fontSrc));
console.log('Font kopyalandı:', fontDest);
```

- [ ] **Step 4: Font dosyasını kopyala**

```bash
cd packages/api
npm run copy-font
```

Beklenen çıktı: `Font kopyalandı: .../packages/api/src/assets/inter-400.woff`

- [ ] **Step 5: Failing test yaz**

`packages/api/tests/card-renderer.test.js` dosyasını oluştur:

```js
import { jest } from '@jest/globals';

jest.unstable_mockModule('node:fs', () => ({
  readFileSync: jest.fn().mockReturnValue(Buffer.alloc(100)),
}));

jest.unstable_mockModule('satori', () => ({
  default: jest.fn().mockResolvedValue('<svg width="1200" height="630"></svg>'),
}));

jest.unstable_mockModule('@resvg/resvg-js', () => ({
  Resvg: jest.fn().mockImplementation(() => ({
    render: jest.fn().mockReturnValue({
      asPng: jest.fn().mockReturnValue(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      ),
    }),
  })),
}));

const { truncate, renderCard } = await import('../src/lib/card-renderer.js');

const sampleData = {
  title: 'Yol çökmesi',
  location_text: 'Atatürk Cad.',
  days_count: 23,
  city_name: 'Adana',
  total_reporters: 14,
  twitter_handle: null,
};

test('truncate kısa stringi değiştirmez', () => {
  expect(truncate('kısa', 10)).toBe('kısa');
});

test('truncate uzun stringi kısaltır ve … ekler', () => {
  const result = truncate('abcdefghij', 5);
  expect(result).toBe('abcd…');
  expect(result).toHaveLength(5);
});

test('truncate null/undefined için boş string döner', () => {
  expect(truncate(null, 10)).toBe('');
  expect(truncate(undefined, 10)).toBe('');
});

test('renderCard Buffer döner', async () => {
  const result = await renderCard(sampleData);
  expect(Buffer.isBuffer(result)).toBe(true);
  expect(result.length).toBeGreaterThan(0);
});

test('renderCard days_count=0 ile çalışır', async () => {
  const result = await renderCard({ ...sampleData, days_count: 0 });
  expect(Buffer.isBuffer(result)).toBe(true);
});
```

- [ ] **Step 6: Testi çalıştır → FAIL bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js tests/card-renderer.test.js --no-coverage
```

Beklenen: `Cannot find module '../src/lib/card-renderer.js'`

- [ ] **Step 7: card-renderer.js implementasyonunu yaz**

`packages/api/src/lib/card-renderer.js` dosyasını oluştur:

```js
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const _buf = readFileSync(join(__dirname, '../assets/inter-400.woff'));
const fontData = _buf.buffer.slice(_buf.byteOffset, _buf.byteOffset + _buf.byteLength);

export function truncate(str, max) {
  if (!str) return '';
  return str.length <= max ? str : str.slice(0, max - 1) + '…';
}

function buildElement(data) {
  const title = truncate(
    data.city_name ? `${data.title} — ${data.city_name}` : data.title,
    50
  );
  const counter = data.days_count > 0
    ? {
        type: 'div',
        props: {
          style: { color: '#e74c3c', fontSize: '96px', fontWeight: '900', lineHeight: '1', marginBottom: '12px' },
          children: `${data.days_count} GÜNDÜR`,
        },
      }
    : {
        type: 'div',
        props: {
          style: { color: '#e74c3c', fontSize: '64px', fontWeight: '900', lineHeight: '1', marginBottom: '12px' },
          children: 'BUGÜN BİLDİRİLDİ',
        },
      };

  return {
    type: 'div',
    props: {
      style: {
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        background: '#1a1a2e',
        padding: '48px',
        fontFamily: 'Inter',
      },
      children: [
        {
          type: 'div',
          props: {
            style: { display: 'flex', alignItems: 'center', gap: '12px' },
            children: [
              {
                type: 'div',
                props: {
                  style: {
                    width: '36px', height: '36px', background: '#e74c3c',
                    borderRadius: '50%', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: '22px', color: '#fff', fontWeight: '900',
                  },
                  children: '!',
                },
              },
              {
                type: 'span',
                props: {
                  style: { color: '#aaaaaa', fontSize: '18px', letterSpacing: '3px' },
                  children: 'BASKANA İLET',
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: { display: 'flex', flexDirection: 'column' },
            children: [
              {
                type: 'div',
                props: {
                  style: { color: '#ffffff', fontSize: '48px', fontWeight: '700', lineHeight: '1.2', marginBottom: '16px' },
                  children: title,
                },
              },
              counter,
              {
                type: 'div',
                props: {
                  style: { color: '#888888', fontSize: '26px' },
                  children: `çözülmedi · ${data.total_reporters ?? 1} kişi bildirdi`,
                },
              },
            ],
          },
        },
        {
          type: 'div',
          props: {
            style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
            children: [
              {
                type: 'span',
                props: {
                  style: { color: '#555555', fontSize: '20px' },
                  children: data.location_text ? `📍 ${truncate(data.location_text, 35)}` : '',
                },
              },
              {
                type: 'span',
                props: {
                  style: { color: '#555555', fontSize: '20px' },
                  children: data.twitter_handle ? `@${data.twitter_handle}` : '',
                },
              },
            ],
          },
        },
      ],
    },
  };
}

export async function renderCard(data) {
  const svg = await satori(buildElement(data), {
    width: 1200,
    height: 630,
    fonts: [{ name: 'Inter', data: fontData, weight: 400, style: 'normal' }],
  });
  const resvg = new Resvg(svg);
  return Buffer.from(resvg.render().asPng());
}
```

- [ ] **Step 8: Testi çalıştır → PASS bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js tests/card-renderer.test.js --no-coverage
```

Beklenen: `5 passed`

- [ ] **Step 9: Commit**

```bash
cd packages/api
git add package.json scripts/copy-font.mjs src/lib/card-renderer.js src/assets/inter-400.woff tests/card-renderer.test.js
git commit -m "feat: add card-renderer with satori PNG generation"
```

---

### Task 2: share-page.js HTML template

**Files:**
- Create: `packages/api/tests/share-page.test.js`
- Create: `packages/api/src/templates/share-page.js`

- [ ] **Step 1: Failing test yaz**

`packages/api/tests/share-page.test.js` dosyasını oluştur:

```js
import { renderSharePage } from '../src/templates/share-page.js';

const sampleData = {
  title: 'Yol çökmesi',
  location_text: 'Atatürk Cad.',
  days_count: 23,
  city_name: 'Adana',
  total_reporters: 14,
  twitter_handle: null,
};

const CARD_URL = 'http://localhost:3000/reports/abc-123/card.png';

test('og:image meta tag ve card URL içerir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('og:image');
  expect(html).toContain(CARD_URL);
});

test('twitter:card summary_large_image içerir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('summary_large_image');
});

test('days_count > 0 iken "gündür" yazar', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain('gündür');
});

test('days_count = 0 iken "bugün bildirildi" yazar', () => {
  const html = renderSharePage({ ...sampleData, days_count: 0 }, CARD_URL);
  expect(html).toContain('bugün bildirildi');
});

test('XSS koruması: title içindeki < kaçırılır', () => {
  const data = { ...sampleData, title: '<script>alert("xss")</script>' };
  const html = renderSharePage(data, CARD_URL);
  expect(html).not.toContain('<script>alert');
  expect(html).toContain('&lt;script&gt;');
});

test('XSS koruması: cardUrl JSON.stringify ile embed edilir', () => {
  const html = renderSharePage(sampleData, CARD_URL);
  expect(html).toContain(JSON.stringify(CARD_URL));
});
```

- [ ] **Step 2: Testi çalıştır → FAIL bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js tests/share-page.test.js --no-coverage
```

Beklenen: `Cannot find module '../src/templates/share-page.js'`

- [ ] **Step 3: share-page.js implementasyonunu yaz**

`packages/api/src/templates/share-page.js` dosyasını oluştur:

```js
function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderSharePage(data, cardUrl) {
  const ogTitle = `${data.title}${
    data.days_count > 0
      ? ` — ${data.days_count} gündür çözülmedi`
      : ' — bugün bildirildi'
  }`;
  const ogDesc = [data.location_text, `${data.total_reporters ?? 1} kişi bildirdi`]
    .filter(Boolean)
    .join(' · ');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(ogTitle)} — Baskana İlet</title>
  <meta property="og:title" content="${esc(ogTitle)}">
  <meta property="og:description" content="${esc(ogDesc)}">
  <meta property="og:image" content="${esc(cardUrl)}">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{background:#0f0f1a;color:#fff;font-family:system-ui,sans-serif;min-height:100vh;
      display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;gap:16px}
    .logo{color:#aaa;font-size:11px;letter-spacing:2px}
    img{max-width:600px;width:100%;border-radius:8px}
    .meta{color:#888;font-size:13px;text-align:center}
    button{background:#e74c3c;color:#fff;border:none;padding:14px 36px;border-radius:8px;
      font-size:17px;font-weight:700;cursor:pointer}
    button:hover{background:#c0392b}
  </style>
</head>
<body>
  <div class="logo">BASKANA İLET</div>
  <img src="${esc(cardUrl)}" alt="${esc(data.title)}">
  <div class="meta">${esc(ogDesc)}</div>
  <button id="btn">📤 Paylaş</button>
  <script>
    (function(){
      var btn=document.getElementById('btn');
      var cardUrl=${JSON.stringify(cardUrl)};
      var title=${JSON.stringify(ogTitle)};
      var text=${JSON.stringify(ogDesc)};
      function download(){var a=document.createElement('a');a.href=cardUrl;a.download='sorun.png';a.click();}
      if(!navigator.share){btn.textContent='⬇️ Görseli İndir';}
      btn.addEventListener('click',async function(){
        try{
          var res=await fetch(cardUrl);
          var blob=await res.blob();
          var file=new File([blob],'sorun.png',{type:'image/png'});
          if(navigator.canShare&&navigator.canShare({files:[file]})){
            await navigator.share({files:[file],title:title,text:text});
          }else if(navigator.share){
            await navigator.share({title:title,text:text,url:location.href});
          }else{
            download();
          }
        }catch(e){
          if(e.name!=='AbortError') download();
        }
      });
    })();
  </script>
</body>
</html>`;
}
```

- [ ] **Step 4: Testi çalıştır → PASS bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js tests/share-page.test.js --no-coverage
```

Beklenen: `6 passed`

- [ ] **Step 5: Commit**

```bash
git add packages/api/tests/share-page.test.js packages/api/src/templates/share-page.js
git commit -m "feat: add share-page HTML template with XSS protection"
```

---

### Task 3: share.js route (iki public endpoint)

**Files:**
- Create: `packages/api/tests/share.test.js`
- Create: `packages/api/src/routes/share.js`

- [ ] **Step 1: Failing test yaz**

`packages/api/tests/share.test.js` dosyasını oluştur:

```js
import { jest } from '@jest/globals';

const reportRow = {
  title: 'Yol çökmesi',
  address_text: 'Atatürk Cad.',
  created_at: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000).toISOString(),
  categories: { name: 'Yol' },
  cities: { name: 'Adana', twitter_handle: null },
  incidents: { report_count: 14 },
};

const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: reportRow, error: null }),
  })),
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ default: mockSupabase }));

jest.unstable_mockModule('../src/lib/card-renderer.js', () => ({
  renderCard: jest.fn().mockResolvedValue(
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  ),
}));

const { default: Fastify } = await import('fastify');
const { default: shareRoute } = await import('../src/routes/share.js');

const buildApp = () => {
  const app = Fastify();
  app.register(shareRoute);
  return app;
};

test('GET /r/:id 200 döner ve text/html döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/report-abc' });
  expect(res.statusCode).toBe(200);
  expect(res.headers['content-type']).toMatch(/text\/html/);
});

test('GET /r/:id sayfası og:image içerir', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/report-abc' });
  expect(res.body).toContain('og:image');
});

test('GET /reports/:id/card.png 200 döner ve image/png döner', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/report-abc/card.png' });
  expect(res.statusCode).toBe(200);
  expect(res.headers['content-type']).toBe('image/png');
});

test('GET /reports/:id/card.png cache-control header içerir', async () => {
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/report-abc/card.png' });
  expect(res.headers['cache-control']).toContain('max-age=3600');
});

test('rapor yoksa /r/:id 404 döner', async () => {
  mockSupabase.from.mockReturnValueOnce({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
  });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/r/nonexistent' });
  expect(res.statusCode).toBe(404);
});

test('rapor yoksa /reports/:id/card.png 404 döner', async () => {
  mockSupabase.from.mockReturnValueOnce({
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn().mockResolvedValue({ data: null, error: { message: 'not found' } }),
  });
  const app = buildApp();
  const res = await app.inject({ method: 'GET', url: '/reports/nonexistent/card.png' });
  expect(res.statusCode).toBe(404);
});
```

- [ ] **Step 2: Testi çalıştır → FAIL bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js tests/share.test.js --no-coverage
```

Beklenen: `Cannot find module '../src/routes/share.js'`

- [ ] **Step 3: share.js implementasyonunu yaz**

`packages/api/src/routes/share.js` dosyasını oluştur:

```js
import { renderCard } from '../lib/card-renderer.js';
import { renderSharePage } from '../templates/share-page.js';

async function getShareData(id, supabase) {
  const { data: report, error } = await supabase
    .from('reports')
    .select('title, address_text, created_at, categories(name), cities(name, twitter_handle), incidents(report_count)')
    .eq('id', id)
    .eq('status', 'approved')
    .single();

  if (error || !report) return null;

  const days = Math.floor(
    (Date.now() - new Date(report.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    title: report.title,
    location_text: report.address_text,
    days_count: days,
    city_name: report.cities?.name ?? null,
    total_reporters: report.incidents?.report_count ?? 1,
    twitter_handle: report.cities?.twitter_handle ?? null,
  };
}

export default async function shareRoute(fastify) {
  fastify.get('/r/:id', async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const data = await getShareData(req.params.id, supabase);
    if (!data) {
      return reply.code(404).type('text/html').send('<p>Bildirim bulunamadı.</p>');
    }
    const host = req.headers.host || req.hostname;
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const cardUrl = `${protocol}://${host}/reports/${req.params.id}/card.png`;
    return reply.type('text/html').send(renderSharePage(data, cardUrl));
  });

  fastify.get('/reports/:id/card.png', async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const data = await getShareData(req.params.id, supabase);
    if (!data) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    const png = await renderCard(data);
    return reply
      .type('image/png')
      .header('Cache-Control', 'public, max-age=3600')
      .send(png);
  });
}
```

- [ ] **Step 4: Testi çalıştır → PASS bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js tests/share.test.js --no-coverage
```

Beklenen: `6 passed`

- [ ] **Step 5: Commit**

```bash
git add packages/api/tests/share.test.js packages/api/src/routes/share.js
git commit -m "feat: add /r/:id share page and /reports/:id/card.png route"
```

---

### Task 4: server.js'e kayıt

**Files:**
- Modify: `packages/api/src/server.js`

- [ ] **Step 1: shareRoute import'unu ve kaydını ekle**

`packages/api/src/server.js` dosyasında mevcut import bloğunun sonuna şunu ekle:

```js
import shareRoute from './routes/share.js';
```

`server.register(scorecardsRoute, ...)` satırından sonrasına şunu ekle:

```js
server.register(shareRoute);
```

Sonuç — `server.js` içindeki register bloğu şöyle görünmeli:

```js
server.register(reportsRoute, { prefix: '/reports' });
server.register(supportsRoute, { prefix: '/reports' });
server.register(moderationRoute, { prefix: '/moderation' });
server.register(leaderboardRoute, { prefix: '/leaderboard' });
server.register(profileRoute, { prefix: '/profile' });
server.register(scorecardsRoute, { prefix: '/scorecards' });
server.register(shareRoute);
server.register(adminModerationRoute, { prefix: '/admin/moderation' });
server.register(adminStatsRoute, { prefix: '/admin/stats' });
server.register(adminUsersRoute, { prefix: '/admin/users' });
server.register(adminFilterLogsRoute, { prefix: '/admin/filter-logs' });
server.register(adminCitiesRoute, { prefix: '/admin/cities' });
```

- [ ] **Step 2: Tüm testleri çalıştır → PASS bekleniyor**

```bash
cd packages/api
node --experimental-vm-modules ../../node_modules/jest/bin/jest.js --no-coverage
```

Beklenen: tüm test dosyaları pass, 0 failure.

- [ ] **Step 3: Commit**

```bash
git add packages/api/src/server.js
git commit -m "feat: register share routes in server.js"
```
