# Vatandaş Web Uygulaması — Tasarım Dokümanı

> **For agentic workers:** Use superpowers:subagent-driven-development to implement this spec.

**Hedef:** Vatandaşın telefon numarasıyla giriş yapıp mahalle sorunlarını bildirebileceği, haritada görebileceği ve sosyal medyada paylaşabileceği PWA web uygulaması.

---

## Mimari

Tek paket: `packages/web` — React + Vite PWA. Mevcut `packages/admin` ile aynı stack, aynı Supabase projesi.

```
packages/web/
  src/
    pages/          # Landing, Login, App sayfaları
    components/     # Paylaşılan UI bileşenleri
    lib/            # supabase.ts, api.ts
    hooks/          # useAuth, useReports, useLocation
  public/
    manifest.json   # PWA manifest
```

**Bağımlılıklar:**
| Paket | Kullanım |
|---|---|
| `react-router-dom` | Sayfa yönlendirme |
| `leaflet` + `react-leaflet` | Harita |
| `@supabase/supabase-js` | Auth + DB |

**Env değişkenleri** (`.env`):
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_API_URL=http://localhost:3000
```

---

## Route Yapısı

```
/                   → Landing Page (herkese açık)
/login              → Auth (telefon OTP)
/app                → Ana Sayfa (giriş gerekli)
/app/map            → Harita
/app/report         → Bildirim Formu
/app/leaderboard    → Sıralama
/app/profile        → Profil
```

`/app/*` route'ları `ProtectedRoute` wrapper'ı ile korunur — giriş yoksa `/login`'e yönlendirir.

---

## Parça 1: Landing Page (`/`)

**Renkler:** Arkaplan `#1a1a2e`, vurgu `#e74c3c`, metin `#ffffff` / `#888888`

**Bölümler (yukarıdan aşağıya):**

1. **Nav** — sol: `⚠️ BASKANA İLET` logosu, sağ: `Giriş Yap` kırmızı butonu (`/login`'e yönlendirir)

2. **Hero** — radial gradient arka plan (`#2d1b4e → #1a1a2e`)
   - Etiket: `ADANA · MERSİN · OSMANİYE`
   - Başlık: "Sorununu Bildir, **Sesi Duyulsun.**" (kırmızı vurgu)
   - Alt başlık: "Mahallenizin sorunlarını fotoğraflayın, biz yetkililere iletiyoruz."
   - CTA butonu: `📱 Hemen Başla` → `/login`
   - İstatistik şeridi: Bildirim sayısı · Çözüm oranı · Şehir sayısı (Supabase'den canlı)

3. **Nasıl Çalışır** — koyu arka plan `#12122a`, başlık "3 adımda bildirim yap"
   - 3 kart **yan yana**, aralarında `→` oku
   - Kart 1: `📷` ikonu, "ADIM 1", "Fotoğraf Çek", açıklama
   - Kart 2: `📍` ikonu, "ADIM 2", "Konumu İşaretle", açıklama
   - Kart 3: `📢` ikonu, "ADIM 3", "Biz İletelim", açıklama
   - Her kart: kırmızı gradient ikon kutusu (52×52px, border-radius 14px)

4. **Kategoriler** — 3×2 grid
   - 🚧 Altyapı · 💡 Elektrik · 🗑️ Temizlik · 🚌 Ulaşım · 🌳 Yeşil Alan · 📌 Diğer
   - Koyu kart `#12122a`, border `#2a2a4a`

5. **Footer** — `© 2026 Baskana İlet · Adana · Mersin · Osmaniye`

**Responsive:** Mobile-first. Nasıl Çalışır kartları mobilde `flex-direction: column`, tablette yan yana.

---

## Parça 2: Auth (`/login`)

**Akış:**
```
1. Kullanıcı telefon numarası girer (+90 5xx xxx xx xx)
2. API'ye POST /auth/send-otp → NetGSM ile 6 haneli SMS gönderilir
3. Kullanıcı SMS kodunu girer
4. API'ye POST /auth/verify-otp → doğrulama
5a. Kullanıcı varsa → Supabase token döner → /app'e yönlendir
5b. Kullanıcı yoksa → şehir seçim ekranı → kayıt → /app'e yönlendir
```

**Ekranlar:**
- `PhoneScreen` — telefon input + "Kod Gönder" butonu
- `OtpScreen` — 6 kutucuklu OTP input + geri sayım (60sn) + "Tekrar Gönder"
- `CityScreen` — yeni kullanıcı için şehir seçimi (Adana / Mersin / Osmaniye)

**API Endpoint'leri** (`packages/api`'ye eklenir):
```
POST /auth/send-otp    { phone }  → NetGSM SMS gönderir, kodu Redis/memory'de saklar
POST /auth/verify-otp  { phone, code } → Supabase kullanıcı oluşturur/bulur, JWT döner
```

**OTP Saklama:** Bellekte `Map<phone, {code, expiresAt}>` — Redis gerekmez, tek sunucu.

**Güvenlik:**
- Kod 6 haneli rastgele sayı, 5 dakika geçerli
- Aynı numaraya 60 saniye içinde tekrar gönderilemez
- 5 yanlış denemede hesap 15 dakika kilitlenir

---

## Parça 3: Vatandaş Uygulaması (`/app/*`)

### Genel Layout
`AppLayout` — içerik alanı + sabit alt navigasyon (5 sekme):
```
🏠 Ana Sayfa  |  🗺️ Harita  |  [🔴 +]  |  🏆 Sıralama  |  👤 Profil
```
Orta sekme: büyük kırmızı daire buton (`+`), üstten taşar.

### Ana Sayfa (`/app`)

**Üst alan:**
- Sol: "Merhaba, [Ad] 👋" + şehir adı
- Sağ: bildirim ikonu

**İstatistik kartları (3 yan yana):**
- Bildirimim (kullanıcının toplam bildirimi)
- Puanım (toplam puan)
- Sıram (liderboard sırası)

**"Gündem" butonu:** Sağ üstte badge'li buton, tıklayınca şehrin en çok desteklenen açık bildirimi modal olarak gösterir.

**Feed:** "MAHALLEMDEKİ SORUNLAR" başlığı altında kullanıcının şehri + ilçesindeki son onaylı bildirimler. Her kart: kategori ikonu + başlık + kaç gündür açık + kaç kişi bildirdi + durum rozeti (AÇIK / ÇÖZÜLDÜ).

### Harita (`/app/map`)

- Leaflet.js, OpenStreetMap tile
- Şehrin onaylı bildirimleri renkli marker olarak (kategori rengi)
- Marker tıklanınca popup: başlık + gün + paylaş butonu
- Üstte kategori filtre çipleri

### Bildirim Formu (`/app/report`)

Tek sayfa, aşağı kaydırılabilir:

1. **Fotoğraf** — tıklanabilir alan, kamera veya galeri seçimi
2. **Kategori** — yatay kaydırılabilir chip listesi
3. **Başlık** — text input (max 200 karakter)
4. **Açıklama** — textarea + sağ altta 🎤 sesli yazım butonu (`SpeechRecognition API`)
5. **Konum** — "📍 Konumum" butonu (Geolocation API ile otomatik doldurur) + adres metni
6. **Gönder** butonu — kırmızı, tam genişlik

**Gönderim akışı:**
- Fotoğraf base64 encode → API'ye `POST /reports`
- Başarıda `/app` ana sayfasına yönlendir + toast bildirim

### Sıralama (`/app/leaderboard`)

- Üstte şehir seçim tab'ı (Adana / Mersin / Osmaniye)
- Top 20 kullanıcı listesi: sıra no + avatar harf + isim + puan
- Kullanıcının kendi sırası her zaman altta sabit gösterilir

### Profil (`/app/profile`)

- Üst: avatar (baş harf dairesi) + isim + şehir + rozet sayısı
- İstatistik şeridi: toplam bildirim · puan · çözülen
- Rozetler grid (kazanılanlar renkli, kazanılmayanlar gri)
- "Bildirimlerim" listesi — pending/approved/resolved/rejected durumlarıyla

---

## PWA Yapılandırması

`public/manifest.json`:
```json
{
  "name": "Baskana İlet",
  "short_name": "BaskanaIlet",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#1a1a2e",
  "theme_color": "#e74c3c",
  "icons": [{ "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" }]
}
```

---

## Hata Durumları

| Durum | Davranış |
|---|---|
| Konum izni reddedildi | Manuel adres girişi alanı gösterilir |
| SMS gönderilemedi | "SMS gönderilemedi, tekrar deneyin" toast |
| Fotoğraf yüklenemedi | "Görsel çok büyük (max 5MB)" hatası |
| Ağ bağlantısı yok | Offline banner gösterilir |
| Giriş süresi doldu | `/login`'e yönlendirir |

---

## Kapsam Dışı

- Push notification (servis worker bildirimleri)
- Çoklu dil desteği
- Belediye hesabı / resmi yanıt akışı
- Ödeme / abonelik
- Uygulama mağazası (App Store / Play Store) paketi
