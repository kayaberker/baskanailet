import authenticate from '../plugins/authenticate.js';

const PERIODS = { weekly: 7, monthly: 30, alltime: null };

export default async function leaderboardRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { period = 'weekly', city_id } = req.query;

    if (!Object.prototype.hasOwnProperty.call(PERIODS, period)) {
      return reply.code(400).send({ error: 'Geçerli period: weekly, monthly, alltime' });
    }

    // alltime: rank by users.points (cumulative)
    if (!PERIODS[period]) {
      let query = supabase
        .from('users')
        .select('id, display_name, points, level, city_id, cities(name)')
        .order('points', { ascending: false })
        .limit(50);
      if (city_id) query = query.eq('city_id', city_id);
      const { data, error } = await query;
      if (error) return reply.code(500).send({ error: error.message });
      return reply.send({ data });
    }

    // weekly/monthly: aggregate points earned from point_logs in the window
    const since = new Date();
    since.setDate(since.getDate() - PERIODS[period]);

    let logsQuery = supabase
      .from('point_logs')
      .select('user_id, amount, users!inner(id, display_name, level, city_id, cities(name))')
      .gte('created_at', since.toISOString());

    if (city_id) logsQuery = logsQuery.eq('users.city_id', city_id);

    const { data: logs, error } = await logsQuery;
    if (error) return reply.code(500).send({ error: error.message });

    // Sum points per user
    const userMap = new Map();
    for (const log of (logs || [])) {
      const uid = log.user_id;
      if (!userMap.has(uid)) {
        userMap.set(uid, { ...log.users, periodPoints: 0 });
      }
      userMap.get(uid).periodPoints += log.amount;
    }

    const ranked = [...userMap.values()]
      .sort((a, b) => b.periodPoints - a.periodPoints)
      .slice(0, 50)
      .map(u => ({ ...u, points: u.periodPoints }));

    return reply.send({ data: ranked });
  });
}
