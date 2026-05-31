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
  icon varchar(50) NOT NULL,
  color varchar(7) NOT NULL
);

-- Rozetler
CREATE TABLE badges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(100) NOT NULL,
  description varchar(255) NOT NULL,
  icon varchar(50) NOT NULL,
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
  representative_report_id uuid,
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

-- Circular FK: incidents ↔ reports — resolved with deferred constraint
ALTER TABLE incidents
  ADD CONSTRAINT fk_incidents_representative_report
  FOREIGN KEY (representative_report_id) REFERENCES reports(id)
  DEFERRABLE INITIALLY DEFERRED;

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

-- Olay rapor sayısını atomik artıran fonksiyon
CREATE OR REPLACE FUNCTION increment_incident_report_count(p_incident_id uuid)
RETURNS void AS $$
  UPDATE incidents SET report_count = report_count + 1 WHERE id = p_incident_id;
$$ LANGUAGE sql;

-- Destek sayısını atomik artıran fonksiyon
CREATE OR REPLACE FUNCTION increment_support_count(p_report_id uuid)
RETURNS void AS $$
  UPDATE reports SET support_count = support_count + 1 WHERE id = p_report_id;
$$ LANGUAGE sql;

-- İlçe karnesi fonksiyonu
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
    COUNT(r.id) FILTER (WHERE r.status = 'resolved' AND r.report_type = 'complaint') AS resolved_count,
    ROUND(
      COUNT(r.id) FILTER (WHERE r.status = 'resolved' AND r.report_type = 'complaint') * 100.0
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

-- İndeksler (performans)
CREATE INDEX idx_reports_city_status ON reports(city_id, status);
CREATE INDEX idx_reports_lat_lng ON reports(lat, lng);
CREATE INDEX idx_point_logs_user ON point_logs(user_id, created_at DESC);
CREATE INDEX idx_reports_user ON reports(user_id, created_at DESC);
CREATE INDEX idx_incidents_city_status ON incidents(city_id, status);
CREATE INDEX idx_incidents_location ON incidents(lat, lng);
CREATE INDEX idx_cities_active ON cities(is_active) WHERE is_active = true;
CREATE INDEX idx_filter_logs_user ON filter_logs(user_id, created_at DESC);
