import { requireAdminRole } from '../../middleware/adminAuth.js';

export default async function adminFilterLogsRoute(fastify) {
  fastify.addHook('preHandler', requireAdminRole);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { type, page = 0, limit = 20 } = request.query;
    const offset = Number(page) * Number(limit);

    let query = supabase
      .from('filter_logs')
      .select('id, user_id, content, filter_type, matched_words, created_at, users(display_name, phone)')
      .order('created_at', { ascending: false });

    if (type && ['hard_block', 'soft_warn'].includes(type)) {
      query = query.eq('filter_type', type);
    }

    const { data, error } = await query.range(offset, offset + Number(limit) - 1);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });
}
