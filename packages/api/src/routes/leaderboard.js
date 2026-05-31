import authenticate from '../plugins/authenticate.js';

const PERIODS = { weekly: 7, monthly: 30, alltime: null };

export default async function leaderboardRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { period = 'weekly', city_id } = req.query;

    if (!Object.prototype.hasOwnProperty.call(PERIODS, period)) {
      return reply.code(400).send({ error: 'Geçerli period: weekly, monthly, alltime' });
    }

    let query = supabase
      .from('users')
      .select('id, display_name, points, level, city_id, cities(name)')
      .order('points', { ascending: false });

    if (city_id) query = query.eq('city_id', city_id);

    if (PERIODS[period]) {
      const since = new Date();
      since.setDate(since.getDate() - PERIODS[period]);
      query = query.gte('created_at', since.toISOString());
    }

    const { data, error } = await query.limit(50);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });
}
