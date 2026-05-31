/**
 * Incident grouping service.
 * Groups nearby duplicate reports into a single incident record.
 */
import supabase from '../config/supabase.js';

const PROXIMITY_METERS = 200;

/**
 * Find an existing incident within proximity or create a new one.
 * @param {object} opts
 * @param {string} opts.cityId
 * @param {string} opts.categoryId
 * @param {number} opts.lat
 * @param {number} opts.lng
 * @param {string} opts.title
 * @param {string} opts.reportId
 * @returns {Promise<{ incident: object, isNew: boolean }>}
 */
export async function findOrCreateIncident({ cityId, categoryId, lat, lng, title, reportId }) {
  const { data: existing, error } = await supabase.rpc('find_nearby_incident', {
    p_city_id: cityId,
    p_category_id: categoryId,
    p_lat: lat,
    p_lng: lng,
    p_radius_meters: PROXIMITY_METERS,
  });

  if (!error && existing && existing.length > 0) {
    const incident = existing[0];
    await supabase.rpc('increment_incident_count', { p_incident_id: incident.id, p_report_id: reportId });
    return { incident, isNew: false };
  }

  const { data: newIncident, error: createError } = await supabase
    .from('incidents')
    .insert({
      city_id: cityId,
      category_id: categoryId,
      lat,
      lng,
      title,
      report_count: 1,
    })
    .select()
    .single();

  if (createError) throw new Error(createError.message);
  return { incident: newIncident, isNew: true };
}
