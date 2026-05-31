import authenticate from '../plugins/authenticate.js';
import { checkContent } from '../services/filter.js';
import { awardPoints } from '../services/gamification.js';
import { checkAndAwardBadges, buildBadgeContext } from '../services/badges.js';
import { findOrCreateIncident } from '../services/incidents.js';

export default async function reportsRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { city_id, category_id, report_type, page = 0 } = req.query;

    let query = supabase
      .from('reports')
      .select('*, users(display_name,level), categories(name,icon,color), cities(name)')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (city_id) query = query.eq('city_id', city_id);
    if (category_id) query = query.eq('category_id', category_id);
    if (report_type) query = query.eq('report_type', report_type);

    const { data, error } = await query.range(page * 20, page * 20 + 19);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.get('/map', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { city_id, category_id } = req.query;
    if (!city_id) return reply.code(400).send({ error: 'city_id zorunlu' });

    let query = supabase
      .from('reports')
      .select('id, lat, lng, title, status, categories(icon, color)')
      .eq('status', 'approved')
      .eq('city_id', city_id);

    if (category_id) query = query.eq('category_id', category_id);

    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.get('/:id/share-data', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { id } = req.params;

    const { data: report, error } = await supabase
      .from('reports')
      .select('title, photo_url, address_text, created_at, categories(name), cities(name), incidents(report_count)')
      .eq('id', id)
      .eq('status', 'approved')
      .single();

    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    const daysSince = Math.floor(
      (Date.now() - new Date(report.created_at).getTime()) / (1000 * 60 * 60 * 24)
    );

    return reply.send({
      title: report.title,
      photo_url: report.photo_url,
      location_text: report.address_text,
      days_count: daysSince,
      category_name: report.categories?.name,
      city_name: report.cities?.name,
      total_reporters: report.incidents?.report_count ?? 1,
    });
  });

  fastify.post('/', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const {
      title, description, category_id, lat, lng,
      address_text, district_id, photo_base64,
      report_type = 'complaint',
    } = req.body || {};

    if (!photo_base64) return reply.code(400).send({ error: 'Fotoğraf zorunlu' });
    if (!title || !category_id || lat == null || lng == null) {
      return reply.code(400).send({ error: 'Başlık, kategori ve konum zorunlu' });
    }
    if (!['complaint', 'thanks'].includes(report_type)) {
      return reply.code(400).send({ error: 'report_type complaint veya thanks olmalı' });
    }

    let softWarn = false;
    if (description) {
      const filter = checkContent(description);
      if (filter.blocked) {
        await supabase.from('filter_logs').insert({
          user_id: req.user.id, content: description,
          filter_type: 'hard_block', matched_words: filter.matchedWords,
        });
        return reply.code(422).send({ error: 'İçerik uygunsuz ifadeler içeriyor', matchedWords: filter.matchedWords });
      }
      if (filter.warned) {
        softWarn = true;
        await supabase.from('filter_logs').insert({
          user_id: req.user.id, content: description,
          filter_type: 'soft_warn', matched_words: filter.matchedWords,
        });
      }
    }

    const photoBuffer = Buffer.from(photo_base64, 'base64');
    const photoPath = `reports/${req.user.id}/${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(photoPath, photoBuffer, { contentType: 'image/jpeg' });
    if (uploadError) return reply.code(500).send({ error: 'Fotoğraf yüklenemedi' });

    const { data: publicUrlData } = supabase.storage.from('photos').getPublicUrl(photoPath);

    const { data: report, error } = await supabase
      .from('reports')
      .insert({
        user_id: req.user.id,
        category_id,
        city_id: req.user.city_id,
        district_id: district_id || null,
        report_type,
        title,
        description: description || null,
        photo_url: publicUrlData.publicUrl,
        lat,
        lng,
        address_text: address_text || null,
        status: 'pending',
        has_soft_warn: softWarn,
      })
      .select()
      .single();
    if (error) return reply.code(500).send({ error: error.message });

    if (report_type === 'complaint') {
      const { incident } = await findOrCreateIncident({
        cityId: req.user.city_id,
        categoryId: category_id,
        lat,
        lng,
        title,
        reportId: report.id,
      });
      await supabase.from('reports').update({ incident_id: incident.id }).eq('id', report.id);
    }

    await awardPoints(req.user.id, 'report_sent', report.id);
    const context = await buildBadgeContext(req.user.id);
    const newBadges = await checkAndAwardBadges(req.user.id, context);

    return reply.code(201).send({ report, newBadges, softWarn });
  });
}
