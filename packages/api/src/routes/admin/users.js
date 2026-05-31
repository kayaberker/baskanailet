import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminUsersRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id, search, page = 0, limit = 20 } = request.query;
    const offset = Number(page) * Number(limit);

    let query = supabase
      .from('users')
      .select('id, display_name, phone, points, level, is_banned, city_id, created_at')
      .order('created_at', { ascending: false })
      .range(offset, offset + Number(limit) - 1);

    if (city_id) query = query.eq('city_id', city_id);
    if (search) query = query.ilike('display_name', `%${search}%`);

    const { data, error } = await query;
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.get('/:id', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: user, error } = await supabase
      .from('users')
      .select('id, display_name, phone, points, level, is_banned, city_id, created_at, user_badges(badges(name,icon,description))')
      .eq('id', id)
      .single();
    if (error || !user) return reply.code(404).send({ error: 'Kullanıcı bulunamadı' });
    return reply.send({ data: user });
  });

  fastify.get('/:id/history', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: user, error } = await supabase
      .from('users')
      .select('points, level')
      .eq('id', id)
      .single();
    if (error || !user) return reply.code(404).send({ error: 'Kullanıcı bulunamadı' });

    const { count: total_reports, error: e1 } = await supabase
      .from('reports').select('*', { count: 'exact', head: true }).eq('user_id', id);
    const { count: rejected_count, error: e2 } = await supabase
      .from('reports').select('*', { count: 'exact', head: true })
      .eq('user_id', id).eq('status', 'rejected');
    if (e1 || e2) return reply.code(500).send({ error: 'Rapor sayısı alınamadı' });

    return reply.send({
      data: {
        total_reports: total_reports ?? 0,
        rejected_count: rejected_count ?? 0,
        points: user.points,
        level: user.level,
      },
    });
  });

  fastify.patch('/:id/ban', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { banned } = request.body || {};
    if (typeof banned !== 'boolean') {
      return reply.code(400).send({ error: 'banned (boolean) zorunlu' });
    }
    const { error } = await supabase
      .from('users').update({ is_banned: banned }).eq('id', id);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ success: true });
  });
}
