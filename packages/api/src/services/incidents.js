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
  const { default: supabase } = await import('../config/supabase.js');

  const { data: nearby } = await supabase
    .from('incidents')
    .select('*')
    .eq('city_id', cityId)
    .eq('category_id', categoryId)
    .eq('status', 'open');

  const existing = findNearbyIncident(nearby || [], lat, lng, categoryId);

  if (existing) {
    await supabase.rpc('increment_incident_report_count', { p_incident_id: existing.id });
    return { incident: existing, isNew: false };
  }

  const { data: incident, error: insertError } = await supabase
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
  if (insertError || !incident) throw insertError || new Error('Olay oluşturulamadı');

  return { incident, isNew: true };
}
