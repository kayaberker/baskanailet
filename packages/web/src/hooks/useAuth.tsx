import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

interface AuthUser { id: string; token: string; cityId: string | null; }
interface AuthCtx { user: AuthUser | null; loading: boolean; signOut: () => void | Promise<void>; setToken: (token: string, cityId: string | null) => void; }

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser({ id: session.user.id, token: session.access_token, cityId: session.user.user_metadata?.city_id ?? null });
      } else {
        // Fallback: check localStorage for OTP-issued tokens
        const token = localStorage.getItem('baskana_token');
        const userId = localStorage.getItem('baskana_user_id');
        const cityId = localStorage.getItem('baskana_city_id');
        if (token) setUser({ id: userId ?? '', token, cityId });
      }
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) setUser({ id: session.user.id, token: session.access_token, cityId: session.user.user_metadata?.city_id ?? null });
      else setUser(null);
    });
    return () => subscription.unsubscribe();
  }, []);

  function setToken(token: string, cityId: string | null) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.sub ?? '';
      setUser({ id: userId, token, cityId });
      localStorage.setItem('baskana_token', token);
      localStorage.setItem('baskana_user_id', userId);
      if (cityId) localStorage.setItem('baskana_city_id', cityId);
    } catch {
      setUser({ id: '', token, cityId });
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    localStorage.removeItem('baskana_token');
    localStorage.removeItem('baskana_user_id');
    localStorage.removeItem('baskana_city_id');
    setUser(null);
  }

  return <Ctx.Provider value={{ user, loading, signOut, setToken }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
