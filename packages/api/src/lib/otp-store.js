import crypto from 'node:crypto';

const store = new Map(); // phone → { code, expiresAt, attempts, sentAt }

export function canSend(phone) {
  const entry = store.get(phone);
  if (!entry) return true;
  return Date.now() - entry.sentAt > 60_000;
}

export function createOtp(phone) {
  const code = String(crypto.randomInt(100000, 1000000));
  store.set(phone, { code, expiresAt: Date.now() + 5 * 60_000, attempts: 0, sentAt: Date.now() });
  return { code };
}

export function verifyOtp(phone, code) {
  const entry = store.get(phone);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) { store.delete(phone); return false; }
  if (entry.attempts >= 5) { store.delete(phone); return false; }
  const a = Buffer.from(entry.code);
  const b = Buffer.from(code.length === 6 ? code : '000000');
  if (!crypto.timingSafeEqual(a, b)) { entry.attempts += 1; return false; }
  store.delete(phone);
  return true;
}

export function clearStore() { store.clear(); }

// Clean up expired entries every 60 seconds
setInterval(() => {
  const now = Date.now();
  for (const [phone, entry] of store) {
    if (now > entry.expiresAt) store.delete(phone);
  }
}, 60_000).unref();
