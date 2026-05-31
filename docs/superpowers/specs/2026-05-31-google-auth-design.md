# Google OAuth + SMS Doğrulama — Tasarım Dokümanı

> **For agentic workers:** Use superpowers:subagent-driven-development to implement this spec.

**Hedef:** Vatandaş giriş ekranına "Google ile Giriş Yap" seçeneği ekle. Yeni kullanıcılar Google OAuth sonrası telefon numarasını SMS ile doğrular. Mevcut kullanıcılar direkt uygulamaya geçer.

---

## Mimari

**Değişen:** `packages/web` — `LoginPage.tsx`, `useAuth.tsx`, yeni `GoogleButton.tsx`

**Değişmeyen:** `packages/api` — `/auth/send-otp` ve `/auth/verify-otp` aynen kullanılır

**Yeni endpoint:** `packages/api` — `PATCH /auth/link-phone`

**Supabase:** Google OAuth provider Dashboard'dan aktif edilmeli (Google Cloud Console client ID/secret gerekir)

---

## Akış

```
Giriş Ekranı
├── [G] Google ile Giriş Yap
└── ─── ya da ───
    Telefon + SMS OTP (mevcut)
```

### Google Akışı

```
1. Kullanıcı "Google ile Giriş Yap" butonuna basar
2. supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/login' } })
3. Google popup/redirect → Supabase session oluşur
4. onAuthStateChange tetiklenir → session.user alınır

5a. Mevcut kullanıcı (users tablosunda phone dolu):
    → saveToken(token, cityId) → /app'e yönlendir

5b. Yeni kullanıcı (phone boş):
    → LoginPage step = 'google-phone'
    → Telefon gir → /auth/send-otp
    → OTP gir → /auth/verify-otp (telefonu sadece doğrulamak için)
    → PATCH /auth/link-phone { phone } → user_metadata güncellenir
    → step = 'city' → şehir seç → /app
```

---

## Dosya Yapısı

```
packages/web/src/
  components/auth/
    GoogleButton.tsx        ← YENİ
  pages/
    LoginPage.tsx           ← GÜNCELLEME (yeni adımlar)
  hooks/
    useAuth.tsx             ← KÜÇÜK GÜNCELLEME (googlePending state)

packages/api/src/routes/
  auth.js                   ← GÜNCELLEME (link-phone endpoint)
```

---

## Bileşen Detayları

### `GoogleButton.tsx`

```tsx
// Supabase OAuth tetikler, hata varsa onError callback'i çağırır
<GoogleButton onError={(msg) => setError(msg)} />
```

- Kırmızı değil beyaz/gri Google rengi (marka kılavuzu uyumu)
- Tam genişlik, border `#2a2a4a`, arka plan `#12122a`
- "G" ikonu + "Google ile Giriş Yap" metni
- Yükleme sırasında disabled

### `LoginPage.tsx` — Yeni adımlar

```typescript
type Step = 'phone' | 'otp' | 'city' | 'google-phone' | 'google-otp'
```

- `google-phone`: Mevcut `PhoneScreen` bileşenini kullanır, `onSent` → `step = 'google-otp'`
- `google-otp`: Mevcut `OtpScreen` bileşenini kullanır, `onVerified` → `PATCH /auth/link-phone` → `step = 'city'`
- Google session aktifken `step === 'phone'` göründüğünde otomatik kontrol:
  - `session.user` varsa → `users` tablosunu kontrol et
  - Telefon yoksa → `step = 'google-phone'`

### `useAuth.tsx`

Google session'ları zaten `onAuthStateChange` ile yakalanır. Ek olarak:
- `googlePending: boolean` state — Google OAuth sonrası telefon doğrulama bekleniyor mu?
- `setGooglePending(true/false)` — LoginPage tarafından kontrol edilir

---

## Yeni API Endpoint

### `PATCH /auth/link-phone`

**Auth:** Zorunlu (Bearer token)

**Body:** `{ phone: string }`

**İşlem:**
1. Token'dan userId çıkar
2. Telefonu normalize et (`+90...`)
3. `users` tablosunda phone güncelle
4. Supabase auth `user_metadata.phone` güncelle

**Response:** `{ success: true }`

**Hata:** 400 geçersiz telefon, 401 auth yok, 409 telefon başka hesapta kayıtlı

---

## UI Detayı

### Giriş Ekranı Layoutu

```
⚠️ BASKANA İLET

┌─────────────────────────────┐
│  [G]  Google ile Giriş Yap  │  bg:#12122a, border:#2a2a4a
└─────────────────────────────┘

──────── ya da ────────

Telefon Numaranız
SMS ile doğrulama kodu gönderilecek.

[05XX XXX XX XX              ]
[        Kod Gönder          ]  bg:#e74c3c
└─────────────────────────────┘
```

---

## Hata Durumları

| Durum | Davranış |
|---|---|
| Google popup kapatıldı / iptal edildi | Sessizce giriş ekranına dön, hata gösterme |
| Google OAuth başarısız (network vb.) | Toast: "Google ile giriş başarısız, tekrar deneyin" |
| Google email zaten SMS hesabıyla aynı | Supabase birleştirir, direkt /app |
| `link-phone` — telefon başka hesapta | Toast: "Bu numara başka bir hesaba kayıtlı" |
| `link-phone` endpoint başarısız | Toast: "Telefon kaydedilemedi, tekrar deneyin" |
| Telefon onayında yanlış OTP | Mevcut OTP hata mesajı (değişmez) |

---

## Kapsam Dışı

- Apple ile Giriş Yap
- Facebook ile Giriş Yap
- Google hesabını sonradan SMS hesabıyla birleştirme (yönetici paneli)
- Telefon değiştirme akışı
