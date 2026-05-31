export const POINT_VALUES = {
  report_sent: 10,
  approved: 15,
  support: 2,
  invite: 20,
  daily_streak: 5,
  rejected: -5,
};

export const LEVELS = [
  { level: 1, title: 'Vatandaş',           min: 0,    max: 30   },
  { level: 2, title: 'Gözlemci',           min: 31,   max: 150  },
  { level: 3, title: 'Mahalle Bekçisi',    min: 151,  max: 400  },
  { level: 4, title: 'Mahalle Koruyucusu', min: 401,  max: 1000 },
  { level: 5, title: 'Akıl İnsan',         min: 1001, max: 2499 },
  { level: 6, title: 'Şehir Elçisi',       min: 2500, max: Infinity },
];

export function calculateLevel(points) {
  const entry = [...LEVELS].reverse().find(l => points >= l.min) ?? LEVELS[0];
  return entry.level;
}

export async function awardPoints(userId, reason, reportId = null) {
  const amount = POINT_VALUES[reason];
  if (amount === undefined) throw new Error(`Bilinmeyen puan sebebi: ${reason}`);

  const { default: supabase } = await import('../config/supabase.js');

  const { data: user, error } = await supabase
    .from('users')
    .select('points')
    .eq('id', userId)
    .single();
  if (error) throw error;

  const newPoints = Math.max(0, user.points + amount);
  const newLevel = calculateLevel(newPoints);

  const { data: updated, error: updateError } = await supabase
    .from('users')
    .update({ points: newPoints, level: newLevel })
    .eq('id', userId)
    .select('points, level')
    .single();
  if (updateError || !updated) throw updateError || new Error('Kullanıcı güncellenemedi');

  await supabase.from('point_logs').insert({
    user_id: userId,
    amount,
    reason,
    report_id: reportId,
  });

  return {
    points: updated.points,
    level: updated.level,
    levelChanged: updated.level !== calculateLevel(user.points),
  };
}
