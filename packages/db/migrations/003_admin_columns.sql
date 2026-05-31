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
