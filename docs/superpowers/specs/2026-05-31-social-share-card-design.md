# Sosyal Medya Paylaşım Kartı — Tasarım Dokümanı

> **For agentic workers:** Use superpowers:subagent-driven-development to implement this spec.

**Hedef:** Vatandaşın bildirdiği bir sorunu tek tıkla WhatsApp/Twitter/Instagram'da paylaşabilmesi için herkese açık bir URL ve PNG kart sistemi.

---

## Mimari

İki yeni endpoint `packages/api`'ye eklenir:

```
GET /r/:id                   → HTML paylaşım sayfası (OG meta tags dahil)
GET /reports/:id/card.png    → Satori ile üretilmiş PNG kart görseli
```

Mevcut endpoint değişmez:
```
GET /reports/:id/share-data  → Kart verilerini döndürür (zaten var)
```

`/r/:id` ve `/reports/:id/card.png` route'ları Supabase'e doğrudan bağlanır (iç HTTP çağrısı yapmaz). `share-data` route'undaki sorgu `share.js`'e taşınır, iki route aynı `getShareData(id)` helper'ı kullanır.

### Yeni dosyalar

| Dosya | Sorumluluk |
|---|---|
| `packages/api/src/lib/card-renderer.js` | Satori → SVG → PNG dönüşümü |
| `packages/api/src/routes/share.js` | İki yeni route handler |
| `packages/api/src/templates/share-page.js` | HTML template (string export) |

### Yeni bağımlılıklar

| Paket | Kullanım |
|---|---|
| `satori` | JSX-like obje → SVG |
| `@resvg/resvg-js` | SVG → PNG buffer |

Puppeteer gerekmez. Toplam ek boyut ~3MB.

---

## Akış

```
1. Vatandaş /r/abc123 adresini açar
2. API Supabase'den share-data çeker
3. Sunucu HTML döner:
   - <meta og:image> → /reports/abc123/card.png
   - Sayfada kart görseli görünür
   - "Paylaş" butonu
4. Vatandaş "Paylaş"a basar:
   - JS card.png'yi blob olarak fetch eder
   - navigator.share({ files: [pngFile], title, text })
   - Telefon native share sheet açılır
5. WhatsApp'ta link paylaşılırsa:
   - og:image sayesinde otomatik kart önizlemesi görünür
```

---

## Kart Görseli

**Boyut:** 1200×630px (standart OG image oranı)

**Tasarım — Koyu & Çarpıcı:**
```
┌─────────────────────────────────────────┐  bg: #1a1a2e
│ [⚠️] BASKANA İLET                       │  header: #aaa, 11px
│                                          │
│  Yol çökmesi — Seyhan, Adana            │  title: #fff, 36px bold
│  23 GÜNDÜR          ← #e74c3c, 84px     │  counter: kırmızı, büyük
│  çözülmedi · 14 kişi bildirdi           │  meta: #888, 24px
│                                          │
│  📍 Atatürk Cad.    @AdanaBuyuksehir    │  footer: #555, 20px
└─────────────────────────────────────────┘
```

**Font:** Inter (Türkçe karakter desteği tam). `@fontsource/inter` npm paketi eklenir; `packages/api/node_modules/@fontsource/inter/files/inter-latin-ext-400-normal.woff` dosyası `fs.readFileSync` ile startup'ta okunur, `ArrayBuffer` olarak Satori'ye verilir. Bir kez yüklenir, modül kapsamında cache'lenir.

**`days_open` özel durumları:**
- 0 gün → "BUGÜN BİLDİRİLDİ" yazar, kırmızı sayaç gizlenir
- Uzun adres → max 35 karakter, fazlası `…` ile kısaltılır

**Cache:** `Cache-Control: public, max-age=3600`

---

## Paylaşım Sayfası (`/r/:id`)

HTML içeriği:
- Minimal header ("Baskana İlet")
- Kart görseli (`<img src="/reports/:id/card.png">`)
- Büyük "📤 Paylaş" butonu
- Rapor özeti (başlık, konum, gün sayısı)

**Web Share API:**
```js
navigator.share({
  files: [new File([blob], 'sorun.png', { type: 'image/png' })],
  title: 'Yol çökmesi — 23 gündür çözülmedi',
  text: 'Seyhan, Adana · 14 kişi bildirdi @AdanaBuyuksehir'
})
```

**Fallback (masaüstü / desteklenmeyen tarayıcı):**
`navigator.canShare()` false ise buton "⬇️ Görseli İndir" olur — `<a download="sorun.png">` ile direkt indirme.

**OG meta tags:**
```html
<meta property="og:image" content="https://.../reports/:id/card.png">
<meta property="og:title" content="...">
<meta property="og:description" content="...">
<meta name="twitter:card" content="summary_large_image">
```

---

## Hata Durumları

| Durum | Davranış |
|---|---|
| Rapor bulunamadı | `/r/:id` → 404 HTML sayfası ("Bu rapor bulunamadı") |
| `share-data` eksik alan | Eksik alan boş bırakılır, crash olmaz |
| PNG üretimi başarısız | 500 döner; paylaşım sayfası çalışmaya devam eder |
| Font yüklenemedi | Startup'ta hata fırlatır, container başlamaz |

---

## Test Stratejisi

| Test | Kontrol |
|---|---|
| `card-renderer.js` unit | Sahte share-data → PNG buffer, `buffer.length > 0` |
| `/r/:id` integration | 200 döner, HTML `og:image` tag içeriyor |
| `/reports/:id/card.png` integration | `Content-Type: image/png`, 200 döner |
| 404 durumu | Olmayan ID → 404 döner |

---

## Kapsam Dışı

- Resmi belediye hesabından otomatik paylaşım (Twitter API izni gerektirir)
- Birden fazla kart tasarımı seçeneği
- Paylaşım istatistiği takibi (kaç kez paylaşıldı)
- Mobil uygulama entegrasyonu
