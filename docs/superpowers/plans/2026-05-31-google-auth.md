# Google OAuth + SMS Doğrulama — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Giriş ekranına "Google ile Giriş Yap" butonu ekle; yeni Google kullanıcıları telefon + SMS ile doğrulandıktan sonra şehir seçerek uygulamaya girer, mevcut kullanıcılar doğrudan /app'e geçer.

**Architecture:** `PATCH /auth/link-phone` yeni endpoint'i Google token'ını doğrular, OTP'yi onaylar ve `users` tablosuna telefon yazar. Frontend'de `GoogleButton` bileşeni Supabase OAuth'u tetikler; geri dönen session yeni kullanıcıysa `LoginPage`'i `'google-phone'` → `'google-otp'` → `'city'` adımlarına yönlendirir.

**Tech Stack:** React 18 + TypeScript + Supabase JS SDK, Fastify 4 + Node.js ESM, Vitest, Jest 29

---

## Dosya Yapısı

| Dosya | İşlem | Sorumluluk |
|---|---|---|
| `packages/api/src/routes/auth.js` | Modify | `PATCH /auth/link-phone` ekle |
| `packages/api/tests/link-phone.test.js` | Create | link-phone endpoint testleri |
| `packages/web/src/lib/api.ts` | Modify | `api.linkPhone` metodu |
| `packages/web/src/lib/api.test.ts` | Modify | linkPhone testi |
| `packages/web/src/components/auth/GoogleButton.tsx` | Create | OAuth butonu |
| `packages/web/src/components/auth/GoogleButton.test.tsx` | Create | GoogleButton testleri |
| `packages/web/src/components/auth/GoogleOtpScreen.tsx` | Create | Google akışı OTP ekranı |
| `packages/web/src/pages/LoginPage.tsx` | Modify | Google adımları + Google butonu |

---

### Task 1: `PATCH /auth/link-phone` API endpoint

**Files:**
- Create: `packages/api/tests/link-phone.test.js`
- Modify: `packages/api/src/routes/auth.js`

- [ ] **Step 1: Failing test dosyasını oluştur**

`packages/api/tests/link-phone.test.js` dosyasını oluştur:

```js
import { jest } from '@jest/globals';
import { createOtp, clearStore } from '../src/lib/otp-store.js';

const mockUser = { id: 'google-uid', user_metadata: {}, app_metadata: { provider: 'google' } };

const makeMockFrom = () => ({
  select: jest.fn().mockReturnThis(),
  eq: jest.fn().mockReturnThis(),
  single: jest.fn().mockResolvedValue({ data: null, error: null }),
  upsert: jest.fn().mockResolvedValue({ error: null }),
});

const mockSupabase = {
  auth: {
    getUser: jest.fn().mockResolvedValue({ data: { user: mockUser }, error: null }),
    admin: { updateUserById: jest.fn().mockResolvedValue({ error: null }) },
  },
  from: jest.fn().mockImplementation(makeMockFrom),
};

jest.unstable_mockModule('../src/config/supabase.js', () => ({ default: mockSupabase }));

const { default: Fastify } = await import('fastify');
const { default: authRoute } = await import('../src/routes/auth.js');

function buildApp() {
  const app = Fastify();
  app.register(authRoute);
  return app;
}

beforeEach(() => {
  clearStore();
  jest.clearAllMocks();
  mockSupabase.auth.getUser.mockResolvedValue({ data: { user: mockUser }, error: null });
  mockSupabase.from.mockImplementation(makeMockFrom);
});

test('başarılı telefon bağlama 200 döner', async () => {
  const phone = '+905551234591';
  const { code } = createOtp(phone);
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(200);
  expect(JSON.parse(res.body)).toEqual({ success: true });
});

test('yanlış OTP ile 400 döner', async () => {
  createOtp('+905551234592');
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone: '+905551234592', code: '000000' },
  });
  expect(res.statusCode).toBe(400);
});

test('Authorization header olmadan 401 döner', async () => {
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    payload: { phone: '+905551234593', code: '123456' },
  });
  expect(res.statusCode).toBe(401);
});

test('geçersiz Supabase token ile 401 döner', async () => {
  const phone = '+905551234594';
  const { code } = createOtp(phone);
  mockSupabase.auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: new Error('invalid') });
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer bad-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(401);
});

test('başka hesapta kayıtlı numara ile 409 döner', async () => {
  const phone = '+905551234595';
  const { code } = createOtp(phone);
  mockSupabase.from.mockImplementation(() => ({
    ...makeMockFrom(),
    single: jest.fn().mockResolvedValue({ data: { id: 'other-user-id' }, error: null }),
  }));
  const app = buildApp();
  const res = await app.inject({
    method: 'PATCH', url: '/auth/link-phone',
    headers: { authorization: 'Bearer valid-token' },
    payload: { phone, code },
  });
  expect(res.statusCode).toBe(409);
});
```

- [ ] **Step 2: Testi çalıştır → FAIL bekleniyor**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && node --experimental-vm-modules node_modules/jest/bin/jest.js packages/api/tests/link-phone.test.js --no-coverage 2>&1
```

Beklenen: `Cannot find route PATCH /auth/link-phone` — 404 döner.

- [ ] **Step 3: `PATCH /auth/link-phone` endpoint'ini `auth.js`'e ekle**

`packages/api/src/routes/auth.js` dosyasındaki `export default async function authRoute(fastify)` içine, mevcut iki endpoint'ten sonra şunu ekle:

```js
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

    await supabase.from('users').upsert({ id: userId, phone: normalized, role: 'citizen' }, { onConflict: 'id' });
    await supabase.auth.admin.updateUserById(userId, {
      user_metadata: { ...data.user.user_metadata, phone: normalized },
    });

    return reply.send({ success: true });
  });
```

- [ ] **Step 4: Testi çalıştır → 5 PASS bekleniyor**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && node --experimental-vm-modules node_modules/jest/bin/jest.js packages/api/tests/link-phone.test.js --no-coverage 2>&1
```

Beklenen: `5 passed`

- [ ] **Step 5: Tüm API testleri hâlâ geçiyor mu kontrol et**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && node --experimental-vm-modules node_modules/jest/bin/jest.js packages/api --no-coverage 2>&1 | tail -5
```

Beklenen: tüm test suites pass, 0 failure.

- [ ] **Step 6: Commit**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && git add packages/api/src/routes/auth.js packages/api/tests/link-phone.test.js && git commit -m "feat(api): PATCH /auth/link-phone — Google kullanıcısı için telefon bağlama"
```

---

### Task 2: `api.linkPhone` web client metodu

**Files:**
- Modify: `packages/web/src/lib/api.ts`
- Modify: `packages/web/src/lib/api.test.ts`

- [ ] **Step 1: `api.test.ts`'e failing test ekle**

`packages/web/src/lib/api.test.ts` dosyasının sonuna şunu ekle:

```ts
describe('api.linkPhone', () => {
  beforeEach(() => mockFetch.mockReset());

  it('PATCH /auth/link-phone çağrısı yapar', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const result = await api.linkPhone('token-abc', '+905551234567', '123456');
    expect(result.success).toBe(true);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/link-phone'),
      expect.objectContaining({ method: 'PATCH' })
    );
  });

  it('API hatasında Error fırlatır', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: 'Bu numara başka bir hesaba kayıtlı' }),
    });

    await expect(api.linkPhone('token-abc', '+905551234567', '000000')).rejects.toThrow(
      'Bu numara başka bir hesaba kayıtlı'
    );
  });
});
```

- [ ] **Step 2: Testi çalıştır → FAIL bekleniyor**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && npx vitest run packages/web/src/lib/api.test.ts 2>&1 | tail -10
```

Beklenen: `api.linkPhone is not a function`

- [ ] **Step 3: `api.ts`'e `linkPhone` metodunu ekle**

`packages/web/src/lib/api.ts` dosyasındaki `getStats:` satırından sonra şunu ekle:

```ts
  linkPhone: (token: string, phone: string, code: string) =>
    apiFetch<{ success: boolean }>('/auth/link-phone', token, { method: 'PATCH', body: JSON.stringify({ phone, code }) }),
```

- [ ] **Step 4: Testi çalıştır → PASS bekleniyor**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && npx vitest run packages/web/src/lib/api.test.ts 2>&1 | tail -10
```

Beklenen: tüm testler pass.

- [ ] **Step 5: Commit**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && git add packages/web/src/lib/api.ts packages/web/src/lib/api.test.ts && git commit -m "feat(web): api.linkPhone metodu"
```

---

### Task 3: `GoogleButton.tsx` bileşeni

**Files:**
- Create: `packages/web/src/components/auth/GoogleButton.tsx`
- Create: `packages/web/src/components/auth/GoogleButton.test.tsx`

- [ ] **Step 1: Failing test oluştur**

`packages/web/src/components/auth/GoogleButton.test.tsx` dosyasını oluştur:

```tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';

const mockSignInWithOAuth = vi.fn().mockResolvedValue({ error: null });

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { signInWithOAuth: mockSignInWithOAuth },
  },
}));

const { default: GoogleButton } = await import('./GoogleButton');

describe('GoogleButton', () => {
  beforeEach(() => {
    mockSignInWithOAuth.mockReset();
    mockSignInWithOAuth.mockResolvedValue({ error: null });
  });

  it('"Google ile Giriş Yap" metni render olur', () => {
    render(<GoogleButton onError={vi.fn()} />);
    expect(screen.getByText('Google ile Giriş Yap')).toBeInTheDocument();
  });

  it('tıklanınca signInWithOAuth çağrılır', async () => {
    render(<GoogleButton onError={vi.fn()} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() =>
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: expect.stringContaining('/login') },
      })
    );
  });

  it('OAuth hatasında onError çağrılır', async () => {
    mockSignInWithOAuth.mockResolvedValueOnce({ error: new Error('oauth_fail') });
    const onError = vi.fn();
    render(<GoogleButton onError={onError} />);
    fireEvent.click(screen.getByRole('button'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith('Google ile giriş başarısız, tekrar deneyin'));
  });
});
```

- [ ] **Step 2: Testi çalıştır → FAIL bekleniyor**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && npx vitest run packages/web/src/components/auth/GoogleButton.test.tsx 2>&1 | tail -10
```

Beklenen: `Cannot find module './GoogleButton'`

- [ ] **Step 3: `GoogleButton.tsx` implementasyonunu yaz**

`packages/web/src/components/auth/GoogleButton.tsx` dosyasını oluştur:

```tsx
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

interface Props { onError: (msg: string) => void; }

export default function GoogleButton({ onError }: Props) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/login' },
    });
    if (error) {
      onError('Google ile giriş başarısız, tekrar deneyin');
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="w-full flex items-center justify-center gap-3 bg-dark-card border border-dark-border rounded-lg py-3.5 text-white font-semibold text-base disabled:opacity-50"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
      </svg>
      {loading ? 'Yükleniyor...' : 'Google ile Giriş Yap'}
    </button>
  );
}
```

- [ ] **Step 4: Testi çalıştır → 3 PASS bekleniyor**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && npx vitest run packages/web/src/components/auth/GoogleButton.test.tsx 2>&1 | tail -10
```

Beklenen: `3 passed`

- [ ] **Step 5: Commit**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && git add packages/web/src/components/auth/GoogleButton.tsx packages/web/src/components/auth/GoogleButton.test.tsx && git commit -m "feat(web): GoogleButton bileşeni — Supabase OAuth"
```

---

### Task 4: `GoogleOtpScreen.tsx` + `LoginPage.tsx` güncelleme

**Files:**
- Create: `packages/web/src/components/auth/GoogleOtpScreen.tsx`
- Modify: `packages/web/src/pages/LoginPage.tsx`

- [ ] **Step 1: `GoogleOtpScreen.tsx` oluştur**

`packages/web/src/components/auth/GoogleOtpScreen.tsx` dosyasını oluştur:

```tsx
import { useState } from 'react';
import { api } from '@/lib/api';

interface Props {
  phone: string;
  googleToken: string;
  onLinked: () => void;
  onBack: () => void;
}

export default function GoogleOtpScreen({ phone, googleToken, onLinked, onBack }: Props) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.linkPhone(googleToken, phone, code);
      onLinked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="text-[#888] text-sm text-left">← Geri</button>
      <h2 className="text-white text-xl font-bold">Telefon Doğrulama</h2>
      <p className="text-[#888] text-sm">{phone} numarasına gönderildi.</p>
      <input
        type="text"
        inputMode="numeric"
        pattern="\d{6}"
        maxLength={6}
        autoComplete="one-time-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="6 haneli kod"
        className="bg-dark-card border border-dark-border rounded-lg px-4 py-3 text-white text-xl text-center tracking-[0.5em] placeholder-[#444] focus:outline-none focus:border-brand"
        required
      />
      {error && <p className="text-brand text-sm">{error}</p>}
      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="bg-brand text-white py-3.5 rounded-lg font-bold text-base disabled:opacity-50"
      >
        {loading ? 'Doğrulanıyor...' : 'Devam Et'}
      </button>
    </form>
  );
}
```

- [ ] **Step 2: `LoginPage.tsx`'i güncelle**

`packages/web/src/pages/LoginPage.tsx` dosyasını tamamen aşağıdakiyle değiştir:

```tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import PhoneScreen from '@/components/auth/PhoneScreen';
import OtpScreen from '@/components/auth/OtpScreen';
import CityScreen from '@/components/auth/CityScreen';
import GoogleButton from '@/components/auth/GoogleButton';
import GoogleOtpScreen from '@/components/auth/GoogleOtpScreen';

type Step = 'phone' | 'otp' | 'city' | 'google-phone' | 'google-otp';

export default function LoginPage() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [token, setToken] = useState('');
  const [googleSession, setGoogleSession] = useState<Session | null>(null);
  const [googlePhone, setGooglePhone] = useState('');
  const [googleError, setGoogleError] = useState('');
  const { setToken: saveToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      if (session.user.app_metadata?.provider !== 'google') return;
      handleGoogleSession(session);
    });
  }, []);

  async function handleGoogleSession(session: Session) {
    const { data } = await supabase
      .from('users')
      .select('phone, city_id')
      .eq('id', session.user.id)
      .single();
    if (data?.phone) {
      saveToken(session.access_token, data.city_id ?? null);
      navigate('/app');
    } else {
      setGoogleSession(session);
      setStep('google-phone');
    }
  }

  function onSent(p: string) { setPhone(p); setStep('otp'); }

  function onVerified(t: string, isNewUser: boolean) {
    setToken(t);
    if (isNewUser) setStep('city');
    else { saveToken(t, null); navigate('/app'); }
  }

  function onCitySelected(cityId: string) { saveToken(token, cityId); navigate('/app'); }

  function onGooglePhoneSent(p: string) { setGooglePhone(p); setStep('google-otp'); }

  function onGoogleLinked() {
    if (!googleSession) return;
    setToken(googleSession.access_token);
    setStep('city');
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-[#1a1a2e]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-white font-black text-xl">⚠️ BASKANA İLET</span>
        </div>
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6">
          {step === 'phone' && (
            <>
              <GoogleButton onError={setGoogleError} />
              {googleError && <p className="text-brand text-sm mt-2">{googleError}</p>}
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-dark-border" />
                <span className="text-[#555] text-sm">ya da</span>
                <div className="flex-1 h-px bg-dark-border" />
              </div>
              <PhoneScreen onSent={onSent} />
            </>
          )}
          {step === 'otp' && (
            <OtpScreen phone={phone} onVerified={onVerified} onBack={() => setStep('phone')} />
          )}
          {step === 'city' && <CityScreen token={token} onSelected={onCitySelected} />}
          {step === 'google-phone' && <PhoneScreen onSent={onGooglePhoneSent} />}
          {step === 'google-otp' && googleSession && (
            <GoogleOtpScreen
              phone={googlePhone}
              googleToken={googleSession.access_token}
              onLinked={onGoogleLinked}
              onBack={() => setStep('google-phone')}
            />
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Web testlerini çalıştır → hepsi pass**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && npx vitest run packages/web 2>&1 | tail -15
```

Beklenen: tüm web testleri pass.

- [ ] **Step 4: Dev server'da giriş ekranını kontrol et**

Dev server çalışıyorsa (`http://localhost:5176`) `/login` sayfasını aç. Şunu görmen gerekir:
- Üstte: `[G] Google ile Giriş Yap` butonu
- Ortada: `─── ya da ───` ayırıcı
- Altta: `Telefon Numaranız` formu

- [ ] **Step 5: Commit**

```bash
cd "C:\Users\Berker\Desktop\baskanailet\.worktrees\backend" && git add packages/web/src/components/auth/GoogleOtpScreen.tsx packages/web/src/pages/LoginPage.tsx && git commit -m "feat(web): Google OAuth akışı — LoginPage + GoogleOtpScreen"
```
