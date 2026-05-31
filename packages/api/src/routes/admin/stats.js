import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminStatsRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id } = request.query;

    const makeCount = (status) => {
      let q = supabase.from('reports').select('*', { count: 'exact', head: true });
      if (city_id) q = q.eq('city_id', city_id);
      if (status) q = q.eq('status', status);
      return q;
    };

    const [
      { count: total, error: e1 },
      { count: pending, error: e2 },
      { count: approved, error: e3 },
      { count: rejected, error: e4 },
    ] = await Promise.all([
      makeCount(), makeCount('pending'), makeCount('approved'), makeCount('rejected'),
    ]);

    if (e1 || e2 || e3 || e4) return reply.code(500).send({ error: 'İstatistik sorgusu başarısız' });
    return reply.send({ total, pending, approved, rejected });
  });

  fastify.get('/trend', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id = null } = request.query;
    const days = Math.max(1, Math.min(365, parseInt(request.query.days, 10) || 30));
    const { data, error } = await supabase.rpc('get_daily_report_trend', {
      p_city_id: city_id || null,
      p_days: days,
    });
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.get('/categories', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id = null } = request.query;
    const { data, error } = await supabase.rpc('get_category_distribution', {
      p_city_id: city_id || null,
    });
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });
}
