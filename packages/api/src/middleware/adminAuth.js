async function getAuthedUser(request) {
  const auth = request.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return { error: 'Missing token', code: 401 };
  }
  const token = auth.slice(7);
  const { default: supabase } = await import('../config/supabase.js');
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return { error: 'Invalid token', code: 401 };

  const { data: dbUser, error: dbError } = await supabase
    .from('users')
    .select('id, role, is_banned')
    .eq('id', user.id)
    .single();

  if (dbError || !dbUser) return { error: 'User not found', code: 401 };
  if (dbUser.is_banned) return { error: 'Account banned', code: 403 };
  return { user: dbUser };
}

export async function requireModeratorOrAdmin(request, reply) {
  const result = await getAuthedUser(request);
  if (result.error) return reply.code(result.code).send({ error: result.error });
  if (!['moderator', 'admin'].includes(result.user.role)) {
    return reply.code(403).send({ error: 'Forbidden' });
  }
  request.adminUser = result.user;
}

export async function requireAdminRole(request, reply) {
  const result = await getAuthedUser(request);
  if (result.error) return reply.code(result.code).send({ error: result.error });
  if (result.user.role !== 'admin') {
    return reply.code(403).send({ error: 'Forbidden' });
  }
  request.adminUser = result.user;
}
