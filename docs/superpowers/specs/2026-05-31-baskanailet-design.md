# Baskanailet — Tasarım Dokümanı

**Tarih:** 2026-05-31  
**Durum:** Onaylandı

---

## Proje Özeti

Baskanailet, vatandaşların şehirdeki sorunları fotoğraflayıp konum bilgisiyle raporlayabildiği, bağımsız ve tarafsız bir sivil denetim platformudur. Belediye entegrasyonu yoktur — platform tamamen bağımsız çalışır. Pilot şehirler: **Adana, Mersin, Osmaniye**.

Temel misyon: Açık, şeffaf, çözüm odaklı bir şehir hafızası oluşturmak. Kullanıcıları platforma bağlı tutmak için oyunlaştırma mekanizmaları kullanılır.

---

## Platform

- **Mobil:** React Native (Expo) — iOS + Android tek kod tabanı
- **Admin Paneli:** React web uygulaması (Vite)
- **Backend API:** Node.js (Fastify)
- **Veritabanı & Altyapı:** Supabase (PostgreSQL, SMS Auth, Storage, Realtime)
- **SMS Bildirimi:** Netgsm

---

## Mimari

```
[React Native App]  ←→  [Supabase]          (auth, storage, realtime)
                    ←→  [Node.js API]        (iş mantığı, oyunlaştırma, filtre)

[React Admin Panel] ←→  [Node.js API]
                    ←→  [Supabase]
```

### Bildirim Gönderme Akışı

1. Kullanıcı fotoğraf + konum girer
2. Fotoğraf Supabase Storage'a yüklenir
3. Node.js API iki katmanlı filtreden geçirir
4. Moderatör kuyruğuna düşer
5. Moderatör onaylarsa: puan/rozet motoru tetiklenir, haritada yayınlanır
6. Moderatör reddederse: gerekçe seçilir, kullanıcıya SMS gönderilir

---

## Özellikler (v1)

| Özellik | Açıklama |
|---|---|
| 📸 Sorun bildirme | Fotoğraf + otomatik GPS konum + kategori seçimi |
| 🎙️ Sesli yazım | Açıklama alanında mikrofon butonu — cihazın yerel speech-to-text'i (iOS/Android native) — emekli kullanıcılar için kritik |
| 🗺️ Harita görünümü | Onaylı bildirimleri kategoriye göre renkli pinlerle göster |
| 👍 Destek ver | "+1 ben de görüyorum" — aynı kullanıcı bir bildirimi bir kez destekleyebilir |
| 🏅 Oyunlaştırma | Puan + Seviye + Rozet sistemi |
| 🏆 Kullanıcı liderlik tablosu | Haftalık / Aylık / Tüm zamanlar — şehre göre filtrelenebilir |
| 🛠️ Admin moderasyon | Manuel onay kuyruğu, red gerekçeleri, kullanıcı yönetimi |
| 📊 İstatistik dashboard | Admin için şehir/kategori bazlı raporlama |
| 🔐 SMS doğrulama | Kayıt zorunlu, troll engeli |
| 🤖 Mükerrer kayıt engelleme | Aynı konuma (50m yarıçap) + aynı kategoriye ait bildirimleri tek "Olay Başlığı" altında grupla — moderatöre 50 ayrı şikayet değil "50 kişinin bildirdiği 1 kronik sorun" gider |
| 📤 Sosyal medya paylaşımı | Bildirim sonrası otomatik görsel şablon (konum + tarih + "X gündür çözülmedi" sayacı) — tek butonla X/Twitter veya Instagram Story'de ilgili belediyeyi etiketleyerek paylaş |
| 🏘️ İlçe/Mahalle karnesi (lig) | Tüm ilçelerin "sorun çözme hızı ve başarı oranı" canlı sıralaması — yerel seçim döneminde başkan adayları için koz veya kabus |
| 🙏 Pozitif bildirim (Teşekkür) | Vatandaş belediyenin iyi icraatını fotoğraflayıp "Teşekkür Bildirimi" açabilir — belediyenin platformu PR alanı olarak görmesini sağlar |

### Kapsam Dışı (v1)

- Belediye entegrasyonu (kasıtlı — tarafsızlık için)
- Muhtar/temsilci paneli (sonraki aşama)
- TC kimlik doğrulama (sonraki aşama)

---

## Kimlik Doğrulama

- **Kayıt:** Telefon numarası + SMS OTP (Supabase Phone Auth)
- **Troll önleme:** Her telefon numarasına yalnızca bir hesap
- **Sonraki aşama:** TC kimlik doğrulama entegrasyonu

---

## İçerik Filtreleme (İki Katmanlı)

### Katman 1 — Sert Engel (otomatik)
Küfür, hakaret, ırkçı ifadeler → bildirim gönderilmez, kullanıcıya anlık uyarı gösterilir.

### Katman 2 — Yumuşak Uyarı (moderatöre düşer)
Yıkıcı/kötümser ifadeler:
- "Bunlardan bir halt olmaz"
- "Zaten çalışmıyorlar"
- "Hiçbir işe yaramazlar"

Bunlar otomatik reddedilmez. Moderatör görür ve kullanıcıya yapıcı dille yeniden yazması önerilir. Platform tonu her zaman **çözüm odaklı** kalır.

Tüm filtre tetiklemeleri `filter_logs` tablosuna kaydedilir (hard_block / soft_warn).

---

## Moderasyon Akışı

1. Bildirim gönderilir → filtreden geçer → admin kuyruğuna düşer
2. Moderatör: fotoğraf + konum + kullanıcı geçmişini görür
3. **Onayla** → puan motoru çalışır, haritada yayınlanır
4. **Reddet** → gerekçe seçilir (7 seçenek), kullanıcıya SMS bilgi verilir
5. **Düzenle** → soft_warn durumlarında moderatör metni düzeltebilir

### Red Gerekçeleri
Konu dışı içerik · Hakaret/küfür · Spam/tekrar · Fotoğraf yetersiz · Konum hatalı · Siyasi içerik · Özel bilgi içeriyor

---

## Oyunlaştırma Sistemi

### Puan Kazanma

| Eylem | Puan |
|---|---|
| Bildirim gönder | +10 |
| Bildirim onaylandı (bonus) | +15 |
| Birine destek ver | +2 |
| Günlük giriş serisi (3 gün) | +5 |
| Arkadaş davet et | +20 |
| Bildirim reddedildi | -5 |

### Seviyeler

| Seviye | Unvan | Puan Aralığı | Yaklaşık Bildirim |
|---|---|---|---|
| 1 | 🌱 Vatandaş | 0–30 | Kayıt olunca |
| 2 | 👀 Gözlemci | 31–150 | ~3–5 bildirim |
| 3 | 🛡️ Mahalle Bekçisi | 151–400 | ~12–15 bildirim |
| 4 | 🦸 Mahalle Koruyucusu | 401–1.000 | ~35–40 bildirim |
| 5 | 🌟 Akıl İnsan | 1.001–2.500 | ~80–100 bildirim |
| 6 | 🏅 Şehir Elçisi | 2.500+ | ~200+ bildirim |

Eğri kasıtlı exponential — ilk seviye atlaması 1–2 bildirimiyle gerçekleşir (anlık tatmin), üst seviyeler uzun vadeli bağlılık gerektirir.

### Rozetler

| Rozet | Tetikleyici |
|---|---|
| 🎯 İlk Adım | İlk bildirim gönderildi |
| 🔟 Aktif Üye | 10 bildirim gönderildi |
| 💯 Yüz Bildirim | 100 bildirim gönderildi |
| ✅ Çözüme Ulaştı | Moderatör bildirimi "çözüldü" olarak işaretledi |
| 🔥 Trend Sorun | Bildirim 50+ destek aldı |
| 📍 Adana'nın Sesi | Adana'da dönemsel en fazla bildirim |
| 🌊 Mersin Bekçisi | Mersin'de dönemsel en fazla bildirim |
| ⛰️ Osmaniye Kartalı | Osmaniye'de dönemsel en fazla bildirim |
| 🛡️ Mahalle Muhafızı | 5 farklı onaylı bildirim bir olay grubu oluşturdu (mükerrer tespiti) |
| 🌿 Çevre Dostu | 10 "Yeşil Alan" kategorisi bildirimi onaylandı |
| 🔍 Yılın Müfettişi | Yıllık en çok onaylanan bildirim sahibi |
| 🙏 Teşekkür Elçisi | 5 pozitif (teşekkür) bildirimi onaylandı |

---

## Mobil Uygulama Ekranları

### Tab Bar Navigasyonu
`Akış · Harita · 📸 Bildir (merkez) · Sıralama · Profil`

### Ana Ekranlar

1. **Kayıt** — Telefon + SMS OTP
2. **Akış** — Yakın çevredeki onaylı bildirimler, +1 destek butonu
3. **Harita** — Renkli kategorili pinler, şehir filtresi
4. **Bildir** — Fotoğraf + otomatik GPS + kategori + açıklama (isteğe bağlı), açıklama alanında 🎙️ mikrofon butonu (sesli yazım), "Gönder → +10 puan" butonu
5. **Sıralama** — Haftalık/Aylık/Tümü liderlik tablosu, şehre göre filtreli
6. **Profil** — Puan, seviye, rozet koleksiyonu, bildirim geçmişi

---

## Veri Modeli

### Tablolar

**users**
```
id uuid PK | phone varchar UNIQUE | display_name varchar
city_id → cities | points integer | level integer
is_banned boolean | tc_verified boolean | created_at
```

**incidents** *(yeni — mükerrer gruplama)*
```
id uuid PK | city_id → cities | category_id → categories
title varchar | representative_report_id → reports
report_count integer DEFAULT 1 | lat decimal | lng decimal
status enum(open|resolved) | created_at | resolved_at
```

**reports**
```
id uuid PK | user_id → users | category_id → categories
city_id → cities | district_id → districts
incident_id → incidents (nullable) | report_type enum(complaint|thanks) DEFAULT 'complaint'
title varchar | description text | photo_url varchar
lat decimal | lng decimal | address_text varchar
status enum(pending|approved|rejected|resolved) | support_count integer
rejected_reason varchar | moderated_by → users | created_at | resolved_at
```

**point_logs**
```
id uuid PK | user_id → users | amount integer
reason enum(report_sent|approved|support|invite|daily_streak|rejected)
report_id → reports | created_at
```

**user_badges**
```
id uuid PK | user_id → users | badge_id → badges | earned_at
```

**report_supports**
```
PK(user_id, report_id) | created_at
```
*(Bileşik PK — aynı kullanıcı aynı bildirimi iki kez destekleyemez)*

**badges**
```
id uuid PK | name varchar | description varchar | icon varchar
trigger_type enum(action|count|region|impact) | trigger_value jsonb
```

**filter_logs**
```
id uuid PK | user_id → users | content text
filter_type enum(hard_block|soft_warn) | matched_words text[] | created_at
```

**cities**
```
id uuid PK | name varchar | is_active boolean
```
*(is_active ile kod değiştirmeden yeni şehir açılır)*

**districts**
```
id uuid PK | city_id → cities | name varchar
```

**categories**
```
id uuid PK | name varchar | icon varchar | color varchar
```
*Başlangıç kategorileri: Altyapı · Elektrik · Temizlik · Ulaşım · Yeşil Alan · Diğer*

---

## Coğrafi Kapsam

**Pilot:** Adana, Mersin, Osmaniye  
**Genişleme:** `cities.is_active = true` ile yeni şehir aktivasyonu yeterli

---

## Mükerrer Kayıt Engelleme

Aynı sorunu bildiren birden fazla kullanıcı olduğunda:
1. Bildirim kabul edilirken **50 metre yarıçap + aynı kategori** kontrolü yapılır
2. Eşleşen aktif bir olay varsa yeni bildirim o olaya bağlanır (`incident_id`), olay `report_count` artar
3. Moderatöre **tek olay kartı** gider: "50 kişinin bildirdiği 1 kronik sorun"
4. Haritada tek pin gösterilir, üstünde "50 bildirim" rozeti

v1'de konum bazlı gruplama yeterli. AI görüntü karşılaştırması gelecek aşamada eklenir.

## Sosyal Medya Paylaşımı

Backend `GET /reports/:id/share-data` endpoint'i şu veriyi döner:
```json
{ "title": "...", "photo_url": "...", "location_text": "...", "days_count": 5, "category_name": "Altyapı" }
```
Mobil uygulama bu veriyle görsel şablon üretir (react-native-view-shot), ardından:
- **X/Twitter:** `@[sehir_belediyesi] #baskanailet` etiketli tweet
- **Instagram Story:** Görsel + konum etiketi

## İlçe/Mahalle Karnesi (Lig)

`GET /scorecards?type=district&city_id=...` endpointi döner:

| Alan | Açıklama |
|---|---|
| district_name | İlçe adı |
| total_reports | Toplam onaylı şikayet sayısı |
| resolved_count | Çözülen şikayet sayısı |
| resolution_rate | Çözüm yüzdesi |
| avg_days_to_resolve | Ortalama çözüm süresi (gün) |

Sıralama: çözüm oranı DESC. Tab bar'da "Karne" sekmesi olarak görünür.

## Pozitif Bildirim (Teşekkür Modülü)

`report_type = 'thanks'` olan bildirimler:
- Akışta yeşil çerçeveyle gösterilir
- Haritada farklı renkte (yeşil) pin
- Moderasyon sürecinden geçer (troll koruması)
- Puan kazandırmaz ama "Teşekkür Elçisi" rozeti verir

---

## Gelecek Aşamalar

1. TC kimlik doğrulama entegrasyonu
2. Muhtar / mahalle temsilcisi paneli (sistem kanıtlandıktan sonra)
3. Diğer şehirlere açılış
4. AI görüntü karşılaştırması (mükerrer tespiti için — konum bazlı yeterli değilse)
5. AI destekli içerik filtresi (OpenAI Moderation API)
