import supabase from '../config/supabase.js';

export default async function authenticate(request, reply) {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return reply.code(401).send({ error: 'Token gerekli' });
  }
  const token = auth.slice(7);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return reply.code(401).send({ error: 'Geçersiz token' });
  }
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', data.user.id)
    .single();
  if (!user) return reply.code(401).send({ error: 'Kullanıcı bulunamadı' });
  if (user.is_banned) return reply.code(403).send({ error: 'Hesap askıya alındı' });
  request.user = user;
}
