import authenticate from '../plugins/authenticate.js';

export default async function profileRoute(fastify) {
  fastify.get('/me', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const userId = req.user.id;

    const [{ data: user }, { data: badges }, { data: reports }] = await Promise.all([
      supabase.from('users').select('*, cities(name)').eq('id', userId).single(),
      supabase.from('user_badges').select('*, badges(*)').eq('user_id', userId),
      supabase.from('reports')
        .select('id, title, status, created_at, support_count, categories(icon)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20),
    ]);

    return reply.send({ user, badges: badges || [], reports: reports || [] });
  });

  fastify.patch('/city', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { city_id } = req.body || {};
    if (!city_id) return reply.code(400).send({ error: 'city_id zorunlu' });
    const { error } = await supabase.from('users').update({ city_id }).eq('id', req.user.id);
    if (error) return reply.code(400).send({ error: 'Geçersiz şehir' });
    return reply.send({ success: true });
  });
}
