export function shouldAwardBadge(badge, context) {
  const { trigger_type, trigger_value } = badge;

  if (trigger_type === 'count' || trigger_type === 'impact') {
    return (context[trigger_value.field] ?? 0) >= trigger_value.value;
  }
  if (trigger_type === 'action') {
    return context.event === trigger_value.event;
  }
  return false;
}

export async function checkAndAwardBadges(userId, context) {
  const { default: supabase } = await import('../config/supabase.js');

  const { data: allBadges } = await supabase.from('badges').select('*');
  const { data: earned } = await supabase
    .from('user_badges')
    .select('badge_id')
    .eq('user_id', userId);

  const earnedIds = new Set((earned || []).map(b => b.badge_id));
  const newBadges = [];

  for (const badge of (allBadges || [])) {
    if (earnedIds.has(badge.id)) continue;
    if (shouldAwardBadge(badge, context)) {
      await supabase.from('user_badges').insert({ user_id: userId, badge_id: badge.id });
      newBadges.push(badge);
    }
  }

  return newBadges;
}

export async function buildBadgeContext(userId, extraContext = {}) {
  const { default: supabase } = await import('../config/supabase.js');

  const { count: reportCount } = await supabase
    .from('reports')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'approved');

  return { report_count: reportCount || 0, ...extraContext };
}
