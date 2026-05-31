import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';

interface AuthUser { id: string; token: string; cityId: string | null; }
interface AuthCtx { user: AuthUser | null; loading: boolean; signOut: () => void; setToken: (token: string, cityId: string | null) => void; }

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser({ id: session.user.id, token: session.access_token, cityId: session.user.user_metadata?.city_id ?? null });
      }
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) setUser({ id: session.user.id, token: session.access_token, cityId: null });
      else setUser(null);
    });
    return () => subscription.unsubscribe();
  }, []);

  function setToken(token: string, cityId: string | null) {
    setUser({ id: '', token, cityId });
  }

  function signOut() {
    supabase.auth.signOut();
    setUser(null);
  }

  return <Ctx.Provider value={{ user, loading, signOut, setToken }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
