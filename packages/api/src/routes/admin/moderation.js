import { requireModeratorOrAdmin } from '../../middleware/adminAuth.js';
import { awardPoints } from '../../services/gamification.js';
import { sendSms, approvalMessage, rejectionMessage } from '../../services/sms.js';
import { checkAndAwardBadges, buildBadgeContext } from '../../services/badges.js';

export default async function adminModerationRoute(fastify) {
  fastify.addHook('preHandler', requireModeratorOrAdmin);

  fastify.get('/', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { city_id, page = 0 } = request.query;
    let query = supabase
      .from('reports')
      .select('*, categories(id,name,icon,color), cities(id,name), districts(id,name), users!user_id(id,display_name,phone,points,level)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    if (city_id) query = query.eq('city_id', city_id);
    const { data, error } = await query.range(Number(page) * 20, Number(page) * 20 + 19);
    if (error) return reply.code(500).send({ error: error.message });
    return reply.send({ data });
  });

  fastify.patch('/:id/approve', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: report, error } = await supabase
      .from('reports').select('*, users(phone)').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    await supabase.from('reports')
      .update({ status: 'approved', moderated_by: request.adminUser.id }).eq('id', id);
    await awardPoints(report.user_id, 'approved', id);
    const context = await buildBadgeContext(report.user_id);
    const newBadges = await checkAndAwardBadges(report.user_id, context);
    sendSms(report.users.phone, approvalMessage()).catch(() => null);
    return reply.send({ success: true, newBadges });
  });

  fastify.patch('/:id/reject', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { reason } = request.body || {};
    const validReasons = ['irrelevant', 'spam', 'offensive', 'other'];
    if (!reason || !validReasons.includes(reason)) {
      return reply.code(400).send({ error: 'Geçerli bir red gerekçesi zorunlu' });
    }
    const { data: report, error } = await supabase
      .from('reports').select('user_id, users(phone)').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    await supabase.from('reports').update({
      status: 'rejected', rejected_reason: reason, moderated_by: request.adminUser.id,
    }).eq('id', id);
    await awardPoints(report.user_id, 'rejected', id);
    sendSms(report.users.phone, rejectionMessage(reason)).catch(() => null);
    return reply.send({ success: true });
  });

  fastify.patch('/:id/resolve', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { data: report, error } = await supabase
      .from('reports').select('user_id').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    await supabase.from('reports').update({
      status: 'resolved', resolved_at: new Date().toISOString(), moderated_by: request.adminUser.id,
    }).eq('id', id);
    const context = await buildBadgeContext(report.user_id, { event: 'report_resolved' });
    const newBadges = await checkAndAwardBadges(report.user_id, context);
    return reply.send({ success: true, newBadges });
  });

  fastify.patch('/:id/edit', async (request, reply) => {
    const { default: supabase } = await import('../../config/supabase.js');
    const { id } = request.params;
    const { description } = request.body || {};
    if (!description) return reply.code(400).send({ error: 'description zorunlu' });
    const { data: report, error } = await supabase
      .from('reports').select('id, has_soft_warn').eq('id', id).single();
    if (error || !report) return reply.code(404).send({ error: 'Bildirim bulunamadı' });
    if (!report.has_soft_warn) return reply.code(400).send({ error: 'Bu bildirim düzenlenemez' });
    await supabase.from('reports').update({ description }).eq('id', id);
    return reply.send({ success: true });
  });
}
