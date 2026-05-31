import authenticate from '../plugins/authenticate.js';

export default async function scorecardsRoute(fastify) {
  fastify.get('/', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { city_id } = req.query;
    if (!city_id) return reply.code(400).send({ error: 'city_id zorunlu' });

    const { data, error } = await supabase.rpc('get_district_scorecards', { p_city_id: city_id });
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });
}
