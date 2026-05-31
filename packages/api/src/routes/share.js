import { renderCard } from '../lib/card-renderer.js';
import { renderSharePage } from '../templates/share-page.js';

async function getShareData(id, supabase) {
  const { data: report, error } = await supabase
    .from('reports')
    .select('title, address_text, created_at, categories(name), cities(name, twitter_handle), incidents(report_count)')
    .eq('id', id)
    .eq('status', 'approved')
    .single();

  if (error || !report) return null;

  const days = Math.floor(
    (Date.now() - new Date(report.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  return {
    title: report.title,
    location_text: report.address_text,
    days_count: days,
    city_name: report.cities?.name ?? null,
    total_reporters: report.incidents?.report_count ?? 1,
    twitter_handle: report.cities?.twitter_handle ?? null,
  };
}

export default async function shareRoute(fastify) {
  fastify.get('/r/:id', async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const data = await getShareData(req.params.id, supabase);
    if (!data) {
      return reply.code(404).type('text/html').send('<p>Bildirim bulunamadı.</p>');
    }
    const rawHost = req.headers.host || req.hostname;
    const host = rawHost.replace(/[^a-zA-Z0-9.\-:[\]]/g, '');
    const protocol = (req.headers['x-forwarded-proto']?.split(',')[0].trim()) || req.protocol;
    const cardUrl = `${protocol}://${host}/reports/${req.params.id}/card.png`;
    return reply.type('text/html').send(renderSharePage(data, cardUrl));
  });

  fastify.get('/reports/:id/card.png', async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const data = await getShareData(req.params.id, supabase);
    if (!data) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    let png;
    try {
      png = await renderCard(data);
    } catch {
      return reply.code(500).send({ error: 'Görsel oluşturulamadı' });
    }
    return reply
      .type('image/png')
      .header('Cache-Control', 'public, max-age=3600')
      .send(png);
  });
}
