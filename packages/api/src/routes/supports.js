import authenticate from '../plugins/authenticate.js';
import { awardPoints } from '../services/gamification.js';

export default async function supportsRoute(fastify) {
  fastify.post('/:id/support', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { id: reportId } = req.params;

    const { error } = await supabase
      .from('report_supports')
      .insert({ user_id: req.user.id, report_id: reportId });

    if (error?.code === '23505') {
      return reply.code(409).send({ error: 'Zaten destek verdiniz' });
    }
    if (error) return reply.code(500).send({ error: error.message });

    await supabase.rpc('increment_support_count', { p_report_id: reportId });
    const { data: report } = await supabase
      .from('reports')
      .select('support_count')
      .eq('id', reportId)
      .single();

    await awardPoints(req.user.id, 'support', reportId);

    return reply.send({ success: true, supportCount: report?.support_count });
  });
}
