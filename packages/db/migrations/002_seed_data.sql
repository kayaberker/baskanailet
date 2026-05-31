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
  ('Adananın Sesi', 'Adanada dönemsel en fazla bildirim', '📍', 'region', '{"city":"Adana"}'),
  ('Mersin Bekçisi', 'Mersinde dönemsel en fazla bildirim', '🌊', 'region', '{"city":"Mersin"}'),
  ('Osmaniye Kartalı', 'Osmaniyede dönemsel en fazla bildirim', '⛰️', 'region', '{"city":"Osmaniye"}'),
  ('Mahalle Muhafızı', '5 bildirimin mükerrer olarak gruplandı', '🛡️', 'count', '{"field":"incident_contribution_count","value":5}'),
  ('Çevre Dostu', '10 Yeşil Alan bildirimi onaylandı', '🌿', 'count', '{"field":"green_report_count","value":10}'),
  ('Yılın Müfettişi', 'Yıllık en çok onaylanan bildirim', '🔍', 'action', '{"event":"yearly_top_reporter"}'),
  ('Teşekkür Elçisi', '5 teşekkür bildirimi onaylandı', '🙏', 'count', '{"field":"thanks_report_count","value":5}');
