import crypto from 'node:crypto';
import { createOtp, verifyOtp, canSend } from '../lib/otp-store.js';

function normalizePhone(phone) {
  return phone.replace(/\s/g, '').replace(/^0/, '+90');
}

function derivePassword(userId) {
  return crypto.createHmac('sha256', process.env.OTP_SECRET || 'dev-secret')
    .update(userId).digest('hex').slice(0, 32);
}

async function sendSms(phone, code) {
  const { NETGSM_USERNAME: user, NETGSM_PASSWORD: pass, NETGSM_HEADER: header } = process.env;
  if (!user || !pass) {
    console.log(`[DEV] SMS skipped — NETGSM not configured (phone: ${phone})`);
    return;
  }
  const url = `https://api.netgsm.com.tr/sms/send/get/?usercode=${user}&password=${pass}&gsmno=${phone}&message=Baskana+İlet+doğrulama+kodunuz:+${code}&msgheader=${header}&dil=TR`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('SMS gönderilemedi');
}

export default async function authRoute(fastify) {
  if (!process.env.OTP_SECRET) {
    fastify.log.warn('OTP_SECRET is not set — using insecure dev fallback');
  }

  fastify.post('/auth/send-otp', async (req, reply) => {
    const { phone } = req.body || {};
    if (!phone) return reply.code(400).send({ error: 'Telefon numarası zorunlu' });
    const normalized = normalizePhone(phone);
    if (!/^\+90\d{10}$/.test(normalized)) return reply.code(400).send({ error: 'Geçersiz telefon numarası' });
    if (!canSend(normalized)) return reply.code(429).send({ error: '60 saniye bekleyin' });
    const { code } = createOtp(normalized);
    try {
      await sendSms(normalized, code);
    } catch {
      return reply.code(500).send({ error: 'SMS gönderilemedi' });
    }
    return reply.send({ message: 'SMS gönderildi' });
  });

  fastify.post('/auth/verify-otp', async (req, reply) => {
    const { phone, code } = req.body || {};
    if (!phone || !code) return reply.code(400).send({ error: 'Telefon ve kod zorunlu' });
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
      return reply.code(400).send({ error: 'Kod 6 haneli rakamlardan oluşmalıdır' });
    }
    const normalized = normalizePhone(phone);
    if (!verifyOtp(normalized, code)) return reply.code(400).send({ error: 'Geçersiz veya süresi dolmuş kod' });

    const { default: supabase } = await import('../config/supabase.js');
    const email = `${normalized.replace(/\D/g, '')}@baskana.local`;

    // Mevcut kullanıcıyı phone ile ara
    const { data: existingUser } = await supabase
      .from('users').select('id').eq('phone', normalized).single();

    let userId;
    let isNewUser = false;

    if (existingUser) {
      userId = existingUser.id;
    } else {
      isNewUser = true;
      // Supabase Auth kullanıcısı oluştur
      const { data: { user }, error } = await supabase.auth.admin.createUser({
        email, email_confirm: true, user_metadata: { phone: normalized },
      });
      if (error) return reply.code(500).send({ error: 'Kullanıcı oluşturulamadı' });
      userId = user.id;
      // Şifre belirle
      await supabase.auth.admin.updateUserById(userId, { password: derivePassword(userId) });
      // public.users kaydı oluştur
      await supabase.from('users').insert({ id: userId, phone: normalized, role: 'citizen' });
    }

    // Giriş yap ve session al
    const { data: { session }, error: signInError } = await supabase.auth.signInWithPassword({
      email, password: derivePassword(userId),
    });
    if (signInError) return reply.code(500).send({ error: 'Oturum açılamadı' });

    return reply.send({ token: session.access_token, isNewUser });
  });

  fastify.patch('/auth/link-phone', async (req, reply) => {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) return reply.code(401).send({ error: 'Token gerekli' });
    const token = auth.slice(7);

    const { phone, code } = req.body || {};
    if (!phone || !code) return reply.code(400).send({ error: 'Telefon ve kod zorunlu' });
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
      return reply.code(400).send({ error: 'Kod 6 haneli rakamlardan oluşmalıdır' });
    }

    const normalized = normalizePhone(phone);
    if (!/^\+90\d{10}$/.test(normalized)) return reply.code(400).send({ error: 'Geçersiz telefon numarası' });

    if (!verifyOtp(normalized, code)) return reply.code(400).send({ error: 'Geçersiz veya süresi dolmuş kod' });

    const { default: supabase } = await import('../config/supabase.js');

    const { data, error: authError } = await supabase.auth.getUser(token);
    if (authError || !data.user) return reply.code(401).send({ error: 'Geçersiz token' });
    const userId = data.user.id;

    const { data: existing } = await supabase.from('users').select('id').eq('phone', normalized).single();
    if (existing && existing.id !== userId) {
      return reply.code(409).send({ error: 'Bu numara başka bir hesaba kayıtlı' });
    }

    const { data: existingUser } = await supabase
      .from('users')
      .select('phone')
      .eq('id', userId)
      .single();

    if (existingUser?.phone && existingUser.phone !== normalized) {
      return reply.code(409).send({ error: 'Hesaba zaten bir numara bağlı' });
    }

    const { error: upsertError } = await supabase.from('users').upsert({ id: userId, phone: normalized, role: 'citizen' }, { onConflict: 'id' });
    if (upsertError) return reply.code(500).send({ error: 'Telefon kaydedilemedi' });
    await supabase.auth.admin.updateUserById(userId, {
      user_metadata: { ...data.user.user_metadata, phone: normalized },
    });

    return reply.send({ success: true, token });
  });
}
