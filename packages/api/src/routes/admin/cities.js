import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminCitiesRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { data, error } = await supabase
      .from('cities')
      .select('id, name, is_active')
      .order('name');
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.patch('/:id', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { is_active } = request.body || {};
    if (typeof is_active !== 'boolean') {
      return reply.code(400).send({ error: 'is_active (boolean) zorunlu' });
    }
    const { error } = await supabase
      .from('cities').update({ is_active }).eq('id', id);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ success: true });
  });
}
