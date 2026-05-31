export default async function statsRoute(fastify) {
  fastify.get('/public', async (_req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const [{ count: total }, { count: resolved }, { count: cityCount }] = await Promise.all([
      supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
      supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'resolved'),
      supabase.from('cities').select('*', { count: 'exact', head: true }).eq('is_active', true),
    ]);
    return reply.send({
      total_reports: (total ?? 0) + (resolved ?? 0),
      resolved_count: resolved ?? 0,
      city_count: cityCount ?? 0,
    });
  });
}
