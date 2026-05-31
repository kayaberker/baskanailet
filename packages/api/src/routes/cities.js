export default async function citiesRoute(fastify) {
  fastify.get('/', async (_req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { data, error } = await supabase
      .from('cities').select('id, name, is_active').eq('is_active', true).order('name');
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });
}
