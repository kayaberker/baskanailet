# Admin Paneli Tasarım Belgesi

**Tarih:** 2026-05-31  
**Proje:** Baskanailet — Vatandaş Bildirim Platformu

---

## 1. Genel Bakış

Belediye çalışanlarının vatandaş bildirimlerini yönetmesi için web tabanlı admin paneli. Adana, Mersin ve Osmaniye şehirlerini kapsar.

**Hedef kullanıcılar:** Admin ve Moderatör rolleri.

---

## 2. Kullanıcı Rolleri

| Rol | Erişim |
|-----|--------|
| `moderator` | Sadece Moderasyon Kuyruğu |
| `admin` | Tüm sayfalar (kuyruk + dashboard + kullanıcı yönetimi + ayarlar) |

Vatandaş hesabıyla giriş → 403 Yetkisiz Erişim sayfası.

---

## 3. Ekranlar ve Sayfa Yapısı

### Sidebar Navigasyon
- 🛠️ Moderasyon Kuyruğu (bekleyen bildirim sayısı rozeti) — her iki rol
- 📊 Dashboard — Admin only
- 👥 Kullanıcılar — Admin only
- 🚫 Filtre Kayıtları — Admin only
- 🏙️ Şehir Ayarları — Admin only

### 3.1 Moderasyon Kuyruğu (Ana Ekran)
Her iki rol erişebilir. Varsayılan sayfa.

- Bekleyen bildirimler listesi: fotoğraf thumbnail, başlık, konum, kategori, kullanıcı adı
- Her bildirim için aksiyonlar:
  - **✓ Onayla** → `status='approved'`, kullanıcıya puan kazandırır
  - **✕ Reddet** → gerekçe seçimi (`irrelevant | spam | offensive | other`)
  - **⭕ Çözüldü** → `status='resolved'`
  - **✏️ Düzenle** → yalnızca `soft_warn` bayraklı bildirimlerde görünür, açıklama metni düzenlenir
- Kullanıcı geçmişi yan paneli: kaç bildirim, kaç red, toplam puan
- Şehir filtresi (Adana / Mersin / Osmaniye)

### 3.2 Dashboard (Admin only)
- 4 özet kart: Toplam · Bekleyen · Onaylanan · Reddedilen
- Günlük bildirim sayısı çizgi grafiği (son 30 gün) — Recharts
- Kategori dağılımı bar/pasta grafiği — Recharts
- İlçe karnesi tablosu: çözüm oranına göre sıralı, mevcut `/scorecards` endpoint'i kullanılır
- Şehir + tarih aralığı filtresi

### 3.3 Kullanıcı Yönetimi (Admin only)
- Kullanıcı listesi: telefon (maskelenmiş), seviye, puan, bildirim sayısı, kayıt tarihi
- Arama (telefon veya ad), şehir filtresi, sayfalama
- Kullanıcı detay sayfası: bildirim geçmişi, kazanılan rozetler, ban/unban butonu

### 3.4 Filtre Kayıtları (Admin only)
- `filter_logs` tablosu görünümü: `hard_block` ve `soft_warn` kayıtları
- Eşleşen kelimeler görünür
- Read-only (düzenleme yok)
- `type` filtresine göre listeleme, sayfalama

### 3.5 Şehir Ayarları (Admin only)
- Şehirlerin `is_active` toggle'ı
- Kategori listesi görüntüleme

---

## 4. Auth ve Rol Modeli

### Giriş Akışı
1. `/login` sayfası — email + şifre formu
2. Supabase `signInWithPassword()` çağrısı
3. `users` tablosundan `role` sütunu okunur
4. `role === 'citizen'` → 403 sayfası
5. `role === 'moderator'` → `/moderation`'a yönlendir
6. `role === 'admin'` → `/moderation`'a yönlendir (sidebar'dan diğer sayfalara geçebilir)

### Veritabanı — Migration 003
```sql
ALTER TABLE users
  ADD COLUMN role TEXT
  NOT NULL DEFAULT 'citizen'
  CHECK (role IN ('citizen', 'moderator', 'admin'));
```

### Hesap Oluşturma
- Supabase Dashboard → Authentication → Users → "Invite user"
- Davetiye gönder → kullanıcı şifre belirler
- `UPDATE users SET role = 'admin' WHERE id = '...'` ile rol ata
- Uygulama içi kayıt/admin oluşturma ekranı **yok**

### Frontend Route Guard (React)
- `AuthContext`: Supabase session + `users.role` çeker
- `ProtectedRoute`: `role` yoksa → `/login`
- `AdminRoute`: `role !== 'admin'` ise → 403 sayfası

### Backend API Guard (Fastify)
- Her `/admin/*` route'u `Authorization: Bearer <jwt>` ister
- Fastify preHandler: JWT doğrula → `users` tablosundan `role` oku
- `requireModeratorOrAdmin`: moderasyon endpoint'leri için
- `requireAdminRole`: tüm diğer `/admin/*` endpoint'ler için

---

## 5. Backend API Endpoint'leri

### 5.1 Moderasyon (Moderatör + Admin)
| Method | Path | Açıklama |
|--------|------|----------|
| GET | `/admin/moderation` | Bekleyen bildirimler kuyruğu. Query: `?city_id=` |
| PATCH | `/admin/moderation/:id/approve` | Onayla, puan kazandır |
| PATCH | `/admin/moderation/:id/reject` | Reddet. Body: `{"reason": "irrelevant\|spam\|offensive\|other"}` |
| PATCH | `/admin/moderation/:id/resolve` | Çözüldü olarak işaretle |
| PATCH | `/admin/moderation/:id/edit` | Açıklama düzenle (soft_warn). Body: `{"description": "..."}` |

### 5.2 Dashboard (Admin only)
| Method | Path | Açıklama |
|--------|------|----------|
| GET | `/admin/stats` | 4 özet sayaç. Query: `?city_id=` |
| GET | `/admin/stats/trend` | Günlük trend. Query: `?city_id=&days=30` |
| GET | `/admin/stats/categories` | Kategori dağılımı. Query: `?city_id=` |
| GET | `/scorecards` | ✅ Mevcut — ilçe karnesi |

### 5.3 Kullanıcı Yönetimi (Admin only)
| Method | Path | Açıklama |
|--------|------|----------|
| GET | `/admin/users` | Kullanıcı listesi. Query: `?city_id=&search=&page=&limit=` |
| GET | `/admin/users/:id` | Kullanıcı detayı: bildirim geçmişi, rozetler, ban durumu |
| GET | `/admin/users/:id/history` | Özet geçmiş (bildirim sayısı, red sayısı, puan). Moderasyon yan paneli de kullanır. |
| PATCH | `/admin/users/:id/ban` | Ban/unban → `users.is_banned`. Body: `{"banned": true}` |

### 5.4 Filtre Kayıtları (Admin only)
| Method | Path | Açıklama |
|--------|------|----------|
| GET | `/admin/filter-logs` | Filtre kayıtları. Query: `?type=hard_block\|soft_warn&page=` |

### 5.5 Şehir Ayarları (Admin only)
| Method | Path | Açıklama |
|--------|------|----------|
| GET | `/admin/cities` | Şehir listesi + aktiflik durumu |
| PATCH | `/admin/cities/:id` | Aktiflik toggle. Body: `{"is_active": true/false}` |

---

## 6. Tech Stack

| Katman | Teknoloji |
|--------|-----------|
| Framework | React 18 + Vite + TypeScript |
| UI bileşenleri | shadcn/ui + TailwindCSS |
| State / data fetching | TanStack Query v5 |
| Grafikler | Recharts |
| Auth | Supabase JS client (`@supabase/supabase-js`) |
| Routing | React Router v6 |

### Proje Yapısı
```
packages/
  admin/                    ← yeni workspace paketi
    src/
      components/
        layout/             ← Sidebar, AppShell
        moderation/         ← ModerationQueue, ReportCard, UserHistoryPanel
        dashboard/          ← StatsCards, TrendChart, CategoryChart
        users/              ← UserList, UserDetail
        shared/             ← ProtectedRoute, AdminRoute
      pages/
        LoginPage.tsx
        ModerationPage.tsx
        DashboardPage.tsx
        UsersPage.tsx
        FilterLogsPage.tsx
        CitySettingsPage.tsx
        UnauthorizedPage.tsx
      lib/
        auth.tsx            ← AuthContext, hooks
        queryClient.ts
        supabase.ts
      App.tsx
      main.tsx
    index.html
    vite.config.ts
    tsconfig.json
    package.json
```

---

## 7. Kapsam Dışı (Bu Versiyon)

- Email bildirimleri (moderatöre yeni bildirim bildirimi)
- Moderatör davet ekranı (Supabase Dashboard ile manuel yapılır)
- Kategori ekleme/silme arayüzü (sadece listeleme var)
- Mobil responsive tasarım (masaüstü öncelikli)
- Gerçek zamanlı kuyruk güncellemesi (Supabase Realtime — sonraki versiyon)
