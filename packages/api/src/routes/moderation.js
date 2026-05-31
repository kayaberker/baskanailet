import authenticate from '../plugins/authenticate.js';
import { awardPoints } from '../services/gamification.js';
import { sendSms, approvalMessage, rejectionMessage } from '../services/sms.js';
import { checkAndAwardBadges, buildBadgeContext } from '../services/badges.js';

export default async function moderationRoute(fastify) {
  fastify.get('/queue', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { page = 0 } = req.query;
    const { data, error } = await supabase
      .from('reports')
      .select('*, users(display_name,phone,level,points), categories(name,icon)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .range(page * 20, page * 20 + 19);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send(data);
  });

  fastify.post('/:id/approve', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { id } = req.params;

    const { data: report } = await supabase
      .from('reports').select('*, users(phone)').eq('id', id).single();
    if (!report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    await supabase.from('reports')
      .update({ status: 'approved', moderated_by: req.user.id }).eq('id', id);

    await awardPoints(report.user_id, 'approved', id);
    const context = await buildBadgeContext(report.user_id);
    const newBadges = await checkAndAwardBadges(report.user_id, context);

    sendSms(report.users.phone, approvalMessage()).catch(() => null);

    return reply.send({ success: true, newBadges });
  });

  fastify.post('/:id/reject', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { id } = req.params;
    const { reason } = req.body || {};
    if (!reason) return reply.code(400).send({ error: 'Red gerekçesi zorunlu' });

    const { data: report } = await supabase
      .from('reports').select('*, users(phone)').eq('id', id).single();
    if (!report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    await supabase.from('reports').update({
      status: 'rejected', rejected_reason: reason, moderated_by: req.user.id,
    }).eq('id', id);

    await awardPoints(report.user_id, 'rejected', id);
    sendSms(report.users.phone, rejectionMessage(reason)).catch(() => null);

    return reply.send({ success: true });
  });

  fastify.post('/:id/resolve', { preHandler: authenticate }, async (req, reply) => {
    const { default: supabase } = await import('../config/supabase.js');
    const { id } = req.params;

    const { data: report } = await supabase
      .from('reports').select('user_id').eq('id', id).single();
    if (!report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });

    await supabase.from('reports')
      .update({ status: 'resolved', resolved_at: new Date().toISOString(), moderated_by: req.user.id })
      .eq('id', id);

    const context = await buildBadgeContext(report.user_id, { event: 'report_resolved' });
    const newBadges = await checkAndAwardBadges(report.user_id, context);

    return reply.send({ success: true, newBadges });
  });
}
