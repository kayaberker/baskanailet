const store = new Map(); // phone → { code, expiresAt, attempts, sentAt }

export function canSend(phone) {
  const entry = store.get(phone);
  if (!entry) return true;
  return Date.now() - entry.sentAt > 60_000;
}

export function createOtp(phone) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  store.set(phone, { code, expiresAt: Date.now() + 5 * 60_000, attempts: 0, sentAt: Date.now() });
  return { code };
}

export function verifyOtp(phone, code) {
  const entry = store.get(phone);
  if (!entry) return false;
  if (Date.now() > entry.expiresAt) { store.delete(phone); return false; }
  if (entry.attempts >= 5) { store.delete(phone); return false; }
  if (entry.code !== code) { entry.attempts += 1; return false; }
  store.delete(phone);
  return true;
}
