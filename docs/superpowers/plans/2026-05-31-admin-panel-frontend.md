# Admin Paneli Frontend Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `packages/admin` React SPA for the admin panel (login, moderation queue, dashboard, user management, filter logs, city settings).

**Architecture:** New npm workspace `packages/admin` with Vite + React 18 + TypeScript. Supabase JS for auth. TanStack Query for server state. shadcn/ui + TailwindCSS for UI. Recharts for charts. Routes guarded by AuthContext that reads `users.role` after login.

**Tech Stack:** React 18, Vite 5, TypeScript 5, shadcn/ui, TailwindCSS 3, TanStack Query v5, Recharts, React Router v6, @supabase/supabase-js v2, Vitest + @testing-library/react

**Prerequisites:** Backend plan must be deployed (admin API endpoints live). Set env vars in `packages/admin/.env`.

---

## File Map

```
packages/admin/
  .env.example
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  tsconfig.node.json
  tailwind.config.ts
  postcss.config.js
  src/
    main.tsx
    App.tsx
    lib/
      supabase.ts          ← Supabase client
      queryClient.ts       ← TanStack Query client
      auth.tsx             ← AuthContext + useAuth hook
      api.ts               ← Typed API fetch functions
    components/
      shared/
        ProtectedRoute.tsx
        AdminRoute.tsx
      layout/
        Sidebar.tsx
        AppShell.tsx
      moderation/
        ReportCard.tsx
        UserHistoryPanel.tsx
        EditDescriptionDialog.tsx
      dashboard/
        StatsCards.tsx
        TrendChart.tsx
        CategoryChart.tsx
        DistrictScorecard.tsx
      users/
        UserList.tsx
        UserDetail.tsx
    pages/
      LoginPage.tsx
      UnauthorizedPage.tsx
      ModerationPage.tsx
      DashboardPage.tsx
      UsersPage.tsx
      FilterLogsPage.tsx
      CitySettingsPage.tsx
  src/test/
    setup.ts
    auth.test.tsx
    ProtectedRoute.test.tsx
```

**Root package.json:** add `"packages/admin"` to workspaces array.

---

### Task 1: Scaffold packages/admin

**Files:**
- Create: `packages/admin/package.json`
- Create: `packages/admin/index.html`
- Create: `packages/admin/vite.config.ts`
- Create: `packages/admin/tsconfig.json`
- Create: `packages/admin/tsconfig.node.json`
- Create: `packages/admin/tailwind.config.ts`
- Create: `packages/admin/postcss.config.js`
- Create: `packages/admin/src/test/setup.ts`
- Create: `packages/admin/.env.example`
- Modify: root `package.json` workspaces array

- [ ] **Step 1: Add packages/admin to root workspaces**

In the root `package.json`, change:
```json
"workspaces": ["packages/*"]
```
This already covers `packages/admin` via glob — no change needed. Confirm by checking the root `package.json`.

- [ ] **Step 2: Create package.json**

```json
{
  "name": "@baskanailet/admin",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "@tanstack/react-query": "^5.56.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.2",
    "recharts": "^2.12.7",
    "lucide-react": "^0.462.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.5.3"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.5.0",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.20",
    "jsdom": "^25.0.1",
    "postcss": "^8.4.47",
    "tailwindcss": "^3.4.13",
    "typescript": "^5.5.3",
    "vite": "^5.4.8",
    "vitest": "^2.1.2"
  }
}
```

- [ ] **Step 3: Create vite.config.ts**

```ts
// packages/admin/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
```

- [ ] **Step 4: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

- [ ] **Step 5: Create tsconfig.node.json**

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 6: Create tailwind.config.ts**

```ts
// packages/admin/tailwind.config.ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#4f8ef7', dark: '#3a70d4' },
        danger: '#e74c3c',
        success: '#4fc97a',
      },
    },
  },
  plugins: [],
} satisfies Config;
```

- [ ] **Step 7: Create postcss.config.js**

```js
// packages/admin/postcss.config.js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

- [ ] **Step 8: Create index.html**

```html
<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Baskana İlet — Admin</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 9: Create test setup**

```ts
// packages/admin/src/test/setup.ts
import '@testing-library/jest-dom';
```

- [ ] **Step 10: Create .env.example**

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_API_URL=http://localhost:3000
```

Copy to `.env` and fill in your Supabase credentials and API URL.

- [ ] **Step 11: Install dependencies**

```bash
cd packages/admin && npm install
```

- [ ] **Step 12: Verify Vite starts**

```bash
cd packages/admin && npm run dev
```

Expected: Vite starts on port 5173 (empty page — no src/main.tsx yet). Ctrl+C to stop.

- [ ] **Step 13: Commit**

```bash
git add packages/admin/
git commit -m "feat: scaffold packages/admin (Vite + React + TS + Tailwind)"
```

---

### Task 2: Supabase client, QueryClient, API client

**Files:**
- Create: `packages/admin/src/lib/supabase.ts`
- Create: `packages/admin/src/lib/queryClient.ts`
- Create: `packages/admin/src/lib/api.ts`

- [ ] **Step 1: Create Supabase client**

```ts
// packages/admin/src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

- [ ] **Step 2: Create QueryClient**

```ts
// packages/admin/src/lib/queryClient.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});
```

- [ ] **Step 3: Create typed API client**

```ts
// packages/admin/src/lib/api.ts

const API_URL = import.meta.env.VITE_API_URL as string;

async function apiFetch<T>(path: string, token: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// --- Types ---

export interface Report {
  id: string;
  title: string;
  description: string | null;
  photo_url: string | null;
  lat: number;
  lng: number;
  address_text: string | null;
  has_soft_warn: boolean;
  created_at: string;
  status: 'pending' | 'approved' | 'rejected' | 'resolved';
  categories: { id: string; name: string; icon: string; color: string };
  cities: { id: string; name: string };
  districts: { id: string; name: string } | null;
  users: { id: string; display_name: string | null; phone: string; points: number; level: number };
}

export interface UserSummary {
  id: string;
  display_name: string | null;
  phone: string;
  points: number;
  level: number;
  is_banned: boolean;
  city_id: string | null;
  created_at: string;
}

export interface UserHistory {
  total_reports: number;
  rejected_count: number;
  points: number;
  level: number;
}

export interface StatsOverview {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface TrendPoint { date: string; count: number }
export interface CategoryPoint { category_id: string; category_name: string; count: number }
export interface FilterLog {
  id: string;
  user_id: string;
  content: string;
  filter_type: 'hard_block' | 'soft_warn';
  matched_words: string[];
  created_at: string;
  users: { display_name: string | null; phone: string };
}
export interface City { id: string; name: string; is_active: boolean }

// --- Moderation ---

export const getModerationQueue = (token: string, city_id?: string, page = 0) =>
  apiFetch<{ data: Report[] }>(`/admin/moderation?${city_id ? `city_id=${city_id}&` : ''}page=${page}`, token);

export const approveReport = (token: string, id: string) =>
  apiFetch<{ success: boolean }>(`/admin/moderation/${id}/approve`, token, { method: 'PATCH' });

export const rejectReport = (token: string, id: string, reason: string) =>
  apiFetch<{ success: boolean }>(`/admin/moderation/${id}/reject`, token, {
    method: 'PATCH', body: JSON.stringify({ reason }),
  });

export const resolveReport = (token: string, id: string) =>
  apiFetch<{ success: boolean }>(`/admin/moderation/${id}/resolve`, token, { method: 'PATCH' });

export const editReportDescription = (token: string, id: string, description: string) =>
  apiFetch<{ success: boolean }>(`/admin/moderation/${id}/edit`, token, {
    method: 'PATCH', body: JSON.stringify({ description }),
  });

export const getUserHistory = (token: string, userId: string) =>
  apiFetch<{ data: UserHistory }>(`/admin/users/${userId}/history`, token);

// --- Stats ---

export const getStats = (token: string, city_id?: string) =>
  apiFetch<StatsOverview>(`/admin/stats${city_id ? `?city_id=${city_id}` : ''}`, token);

export const getStatsTrend = (token: string, city_id?: string, days = 30) =>
  apiFetch<{ data: TrendPoint[] }>(`/admin/stats/trend?days=${days}${city_id ? `&city_id=${city_id}` : ''}`, token);

export const getStatsCategories = (token: string, city_id?: string) =>
  apiFetch<{ data: CategoryPoint[] }>(`/admin/stats/categories${city_id ? `?city_id=${city_id}` : ''}`, token);

// --- Users ---

export const getUsers = (token: string, params: { city_id?: string; search?: string; page?: number }) => {
  const q = new URLSearchParams();
  if (params.city_id) q.set('city_id', params.city_id);
  if (params.search) q.set('search', params.search);
  if (params.page) q.set('page', String(params.page));
  return apiFetch<{ data: UserSummary[] }>(`/admin/users?${q}`, token);
};

export const getUserById = (token: string, id: string) =>
  apiFetch<{ data: UserSummary & { user_badges: { badges: { name: string; icon: string; description: string } }[] } }>(`/admin/users/${id}`, token);

export const banUser = (token: string, id: string, banned: boolean) =>
  apiFetch<{ success: boolean }>(`/admin/users/${id}/ban`, token, {
    method: 'PATCH', body: JSON.stringify({ banned }),
  });

// --- Filter Logs ---

export const getFilterLogs = (token: string, type?: string, page = 0) =>
  apiFetch<{ data: FilterLog[] }>(`/admin/filter-logs?page=${page}${type ? `&type=${type}` : ''}`, token);

// --- Cities ---

export const getCities = (token: string) =>
  apiFetch<{ data: City[] }>('/admin/cities', token);

export const toggleCity = (token: string, id: string, is_active: boolean) =>
  apiFetch<{ success: boolean }>(`/admin/cities/${id}`, token, {
    method: 'PATCH', body: JSON.stringify({ is_active }),
  });
```

- [ ] **Step 4: Commit**

```bash
git add packages/admin/src/lib/
git commit -m "feat: admin Supabase client, QueryClient, typed API client"
```

---

### Task 3: AuthContext, route guards, main entry

**Files:**
- Create: `packages/admin/src/lib/auth.tsx`
- Create: `packages/admin/src/components/shared/ProtectedRoute.tsx`
- Create: `packages/admin/src/components/shared/AdminRoute.tsx`
- Create: `packages/admin/src/main.tsx`
- Create: `packages/admin/src/App.tsx`
- Create: `packages/admin/src/test/auth.test.tsx`
- Create: `packages/admin/src/test/ProtectedRoute.test.tsx`

- [ ] **Step 1: Write failing tests**

```tsx
// packages/admin/src/test/auth.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../lib/auth';

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
    })),
  },
}));

function TestConsumer() {
  const { user, loading } = useAuth();
  if (loading) return <div>loading</div>;
  return <div>{user ? user.role : 'no user'}</div>;
}

describe('AuthContext', () => {
  it('shows loading initially then resolves', async () => {
    render(<AuthProvider><TestConsumer /></AuthProvider>);
    expect(screen.getByText('loading')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('no user')).toBeInTheDocument());
  });
});
```

```tsx
// packages/admin/src/test/ProtectedRoute.test.tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProtectedRoute } from '../components/shared/ProtectedRoute';
import { AdminRoute } from '../components/shared/AdminRoute';

vi.mock('../lib/auth', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../lib/auth';

describe('ProtectedRoute', () => {
  it('redirects to /login when no user', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({ user: null, loading: false });
    render(
      <MemoryRouter initialEntries={['/moderation']}>
        <ProtectedRoute><div>protected</div></ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.queryByText('protected')).toBeNull();
  });

  it('renders children when user exists', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: 'moderator', token: 'tok' }, loading: false,
    });
    render(
      <MemoryRouter>
        <ProtectedRoute><div>protected</div></ProtectedRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('protected')).toBeInTheDocument();
  });
});

describe('AdminRoute', () => {
  it('shows 403 page when moderator tries admin-only route', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: 'moderator', token: 'tok' }, loading: false,
    });
    render(
      <MemoryRouter>
        <AdminRoute><div>admin content</div></AdminRoute>
      </MemoryRouter>
    );
    expect(screen.queryByText('admin content')).toBeNull();
    expect(screen.getByText(/403|yetkisiz/i)).toBeInTheDocument();
  });

  it('renders children when admin', () => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { role: 'admin', token: 'tok' }, loading: false,
    });
    render(
      <MemoryRouter>
        <AdminRoute><div>admin content</div></AdminRoute>
      </MemoryRouter>
    );
    expect(screen.getByText('admin content')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd packages/admin && npm test
```

Expected: FAIL — modules not found

- [ ] **Step 3: Implement AuthContext**

```tsx
// packages/admin/src/lib/auth.tsx
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './supabase';

interface AdminUser {
  id: string;
  role: 'admin' | 'moderator';
  token: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadUserFromSession(session: { access_token: string; user: { id: string } } | null) {
    if (!session) { setUser(null); setLoading(false); return; }
    const { data: dbUser } = await supabase
      .from('users')
      .select('id, role')
      .eq('id', session.user.id)
      .single();
    if (dbUser && (dbUser.role === 'admin' || dbUser.role === 'moderator')) {
      setUser({ id: dbUser.id, role: dbUser.role, token: session.access_token });
    } else {
      setUser(null);
    }
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      loadUserFromSession(session);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoading(true);
      loadUserFromSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return {};
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
```

- [ ] **Step 4: Implement ProtectedRoute and AdminRoute**

```tsx
// packages/admin/src/components/shared/ProtectedRoute.tsx
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen text-gray-500">Yükleniyor...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
```

```tsx
// packages/admin/src/components/shared/AdminRoute.tsx
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
        <h1 className="text-4xl font-bold text-red-500">403</h1>
        <p className="text-gray-500">Yetkisiz erişim. Bu sayfa sadece Admin rolüne açıktır.</p>
      </div>
    );
  }
  return <>{children}</>;
}
```

- [ ] **Step 5: Create main.tsx and App.tsx**

```tsx
// packages/admin/src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './lib/auth';
import { queryClient } from './lib/queryClient';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>
);
```

```tsx
// packages/admin/src/App.tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { AdminRoute } from '@/components/shared/AdminRoute';
import { AppShell } from '@/components/layout/AppShell';
import LoginPage from '@/pages/LoginPage';
import UnauthorizedPage from '@/pages/UnauthorizedPage';
import ModerationPage from '@/pages/ModerationPage';
import DashboardPage from '@/pages/DashboardPage';
import UsersPage from '@/pages/UsersPage';
import FilterLogsPage from '@/pages/FilterLogsPage';
import CitySettingsPage from '@/pages/CitySettingsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppShell>
              <Routes>
                <Route path="/" element={<Navigate to="/moderation" replace />} />
                <Route path="/moderation" element={<ModerationPage />} />
                <Route path="/dashboard" element={<AdminRoute><DashboardPage /></AdminRoute>} />
                <Route path="/users" element={<AdminRoute><UsersPage /></AdminRoute>} />
                <Route path="/filter-logs" element={<AdminRoute><FilterLogsPage /></AdminRoute>} />
                <Route path="/city-settings" element={<AdminRoute><CitySettingsPage /></AdminRoute>} />
              </Routes>
            </AppShell>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
```

Create a minimal CSS file so Tailwind loads:
```css
/* packages/admin/src/index.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 6: Run tests — verify they pass**

```bash
cd packages/admin && npm test
```

Expected: 4 passing

- [ ] **Step 7: Commit**

```bash
git add packages/admin/src/
git commit -m "feat: admin auth context, route guards, App router setup"
```

---

### Task 4: Login page, Unauthorized page, Layout

**Files:**
- Create: `packages/admin/src/pages/LoginPage.tsx`
- Create: `packages/admin/src/pages/UnauthorizedPage.tsx`
- Create: `packages/admin/src/components/layout/Sidebar.tsx`
- Create: `packages/admin/src/components/layout/AppShell.tsx`

Placeholder stubs for other pages (so App compiles):
- Create: `packages/admin/src/pages/ModerationPage.tsx` (stub)
- Create: `packages/admin/src/pages/DashboardPage.tsx` (stub)
- Create: `packages/admin/src/pages/UsersPage.tsx` (stub)
- Create: `packages/admin/src/pages/FilterLogsPage.tsx` (stub)
- Create: `packages/admin/src/pages/CitySettingsPage.tsx` (stub)

- [ ] **Step 1: Create LoginPage**

```tsx
// packages/admin/src/pages/LoginPage.tsx
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

export default function LoginPage() {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    navigate('/moderation', { replace: true });
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const result = await signIn(email, password);
    setLoading(false);
    if (result.error) {
      setError('Geçersiz email veya şifre.');
    } else {
      navigate('/moderation', { replace: true });
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 w-full max-w-sm">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">Baskana İlet</h1>
        <p className="text-sm text-gray-500 mb-8">Admin Paneli</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Şifre</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="bg-brand text-white rounded-lg py-2 text-sm font-medium hover:bg-brand-dark disabled:opacity-50"
          >
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create UnauthorizedPage**

```tsx
// packages/admin/src/pages/UnauthorizedPage.tsx
import { useNavigate } from 'react-router-dom';

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 text-center p-8">
      <h1 className="text-5xl font-bold text-red-500">403</h1>
      <p className="text-gray-600">Bu sayfaya erişim yetkiniz bulunmuyor.</p>
      <button
        onClick={() => navigate('/login')}
        className="mt-4 bg-brand text-white px-6 py-2 rounded-lg text-sm font-medium"
      >
        Giriş Sayfasına Dön
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Create Sidebar**

```tsx
// packages/admin/src/components/layout/Sidebar.tsx
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

const navItems = [
  { to: '/moderation', label: 'Moderasyon Kuyruğu', icon: '🛠️', adminOnly: false },
  { to: '/dashboard', label: 'Dashboard', icon: '📊', adminOnly: true },
  { to: '/users', label: 'Kullanıcılar', icon: '👥', adminOnly: true },
  { to: '/filter-logs', label: 'Filtre Kayıtları', icon: '🚫', adminOnly: true },
  { to: '/city-settings', label: 'Şehir Ayarları', icon: '🏙️', adminOnly: true },
];

export function Sidebar() {
  const { user, signOut } = useAuth();

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col h-screen fixed left-0 top-0">
      <div className="px-4 py-5 border-b border-gray-700">
        <p className="font-bold text-sm">Baskana İlet</p>
        <p className="text-xs text-gray-400">Admin Paneli</p>
      </div>
      <nav className="flex-1 px-2 py-4 flex flex-col gap-1">
        {navItems
          .filter((item) => !item.adminOnly || user?.role === 'admin')
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-brand text-white' : 'text-gray-300 hover:bg-gray-800'
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>
      <div className="px-4 py-4 border-t border-gray-700">
        <button
          onClick={signOut}
          className="w-full text-left text-xs text-gray-400 hover:text-white transition-colors"
        >
          Çıkış Yap ↗
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 4: Create AppShell**

```tsx
// packages/admin/src/components/layout/AppShell.tsx
import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex">
      <Sidebar />
      <main className="ml-56 flex-1 min-h-screen bg-gray-50 p-6">
        {children}
      </main>
    </div>
  );
}
```

- [ ] **Step 5: Create page stubs**

```tsx
// packages/admin/src/pages/ModerationPage.tsx
export default function ModerationPage() { return <div>Moderasyon Kuyruğu (yakında)</div>; }
```
```tsx
// packages/admin/src/pages/DashboardPage.tsx
export default function DashboardPage() { return <div>Dashboard (yakında)</div>; }
```
```tsx
// packages/admin/src/pages/UsersPage.tsx
export default function UsersPage() { return <div>Kullanıcılar (yakında)</div>; }
```
```tsx
// packages/admin/src/pages/FilterLogsPage.tsx
export default function FilterLogsPage() { return <div>Filtre Kayıtları (yakında)</div>; }
```
```tsx
// packages/admin/src/pages/CitySettingsPage.tsx
export default function CitySettingsPage() { return <div>Şehir Ayarları (yakında)</div>; }
```

- [ ] **Step 6: Verify app compiles and runs**

```bash
cd packages/admin && npm run dev
```

Open http://localhost:5173 — should show login page. Log in with an admin account. Should redirect to moderation page with sidebar visible.

- [ ] **Step 7: Commit**

```bash
git add packages/admin/src/
git commit -m "feat: admin login page, layout (sidebar + appshell), page stubs"
```

---

### Task 5: Moderation page

**Files:**
- Modify: `packages/admin/src/pages/ModerationPage.tsx` (replace stub)
- Create: `packages/admin/src/components/moderation/ReportCard.tsx`
- Create: `packages/admin/src/components/moderation/UserHistoryPanel.tsx`
- Create: `packages/admin/src/components/moderation/EditDescriptionDialog.tsx`

- [ ] **Step 1: Create ReportCard**

```tsx
// packages/admin/src/components/moderation/ReportCard.tsx
import { useState } from 'react';
import type { Report } from '@/lib/api';

interface Props {
  report: Report;
  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;
  onResolve: (id: string) => void;
  onEdit: (id: string, description: string) => void;
  onSelectUser: (userId: string) => void;
  disabled: boolean;
}

const REJECT_REASONS = [
  { value: 'irrelevant', label: 'Alakasız' },
  { value: 'spam', label: 'Spam' },
  { value: 'offensive', label: 'Uygunsuz içerik' },
  { value: 'other', label: 'Diğer' },
];

export function ReportCard({ report, onApprove, onReject, onResolve, onEdit, onSelectUser, disabled }: Props) {
  const [showRejectMenu, setShowRejectMenu] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editText, setEditText] = useState(report.description ?? '');

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4">
      {report.photo_url && (
        <img
          src={report.photo_url}
          alt="bildirim"
          className="w-24 h-24 object-cover rounded-lg flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ background: report.categories.color + '20', color: report.categories.color }}
            >
              {report.categories.icon} {report.categories.name}
            </span>
            <h3 className="font-semibold text-gray-900 mt-1 text-sm">{report.title}</h3>
            {report.description && (
              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{report.description}</p>
            )}
            <p className="text-xs text-gray-400 mt-1">
              📍 {report.address_text ?? `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`}
              {report.districts && ` · ${report.districts.name}`}
            </p>
          </div>
          <span className="text-xs text-gray-400 flex-shrink-0">
            {new Date(report.created_at).toLocaleDateString('tr-TR')}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <button
            onClick={() => onApprove(report.id)}
            disabled={disabled}
            className="px-3 py-1 bg-success text-white text-xs rounded-lg font-medium disabled:opacity-50"
          >
            ✓ Onayla
          </button>
          <div className="relative">
            <button
              onClick={() => setShowRejectMenu(!showRejectMenu)}
              disabled={disabled}
              className="px-3 py-1 bg-danger text-white text-xs rounded-lg font-medium disabled:opacity-50"
            >
              ✕ Reddet ▾
            </button>
            {showRejectMenu && (
              <div className="absolute top-8 left-0 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-36">
                {REJECT_REASONS.map((r) => (
                  <button
                    key={r.value}
                    onClick={() => { onReject(report.id, r.value); setShowRejectMenu(false); }}
                    className="block w-full text-left px-3 py-2 text-xs hover:bg-gray-50"
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => onResolve(report.id)}
            disabled={disabled}
            className="px-3 py-1 bg-gray-200 text-gray-700 text-xs rounded-lg font-medium disabled:opacity-50"
          >
            ⭕ Çözüldü
          </button>
          {report.has_soft_warn && (
            <button
              onClick={() => setShowEditDialog(true)}
              disabled={disabled}
              className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-lg font-medium disabled:opacity-50"
            >
              ✏️ Düzenle
            </button>
          )}
          <button
            onClick={() => onSelectUser(report.users.id)}
            className="ml-auto text-xs text-gray-400 hover:text-gray-600"
          >
            👤 {report.users.display_name ?? report.users.phone.slice(0, 7) + '***'}
          </button>
        </div>
      </div>
      {showEditDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="font-semibold text-gray-900 mb-3">Açıklamayı Düzenle</h3>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowEditDialog(false)} className="px-4 py-2 text-sm text-gray-500">İptal</button>
              <button
                onClick={() => { onEdit(report.id, editText); setShowEditDialog(false); }}
                className="px-4 py-2 bg-brand text-white text-sm rounded-lg font-medium"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create UserHistoryPanel**

```tsx
// packages/admin/src/components/moderation/UserHistoryPanel.tsx
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getUserHistory } from '@/lib/api';

export function UserHistoryPanel({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['user-history', userId],
    queryFn: () => getUserHistory(user!.token, userId),
    enabled: !!userId,
  });

  return (
    <div className="w-64 bg-white border-l border-gray-200 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm text-gray-900">Kullanıcı Geçmişi</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
      </div>
      {isLoading ? (
        <p className="text-xs text-gray-400">Yükleniyor...</p>
      ) : data ? (
        <div className="flex flex-col gap-2">
          <Stat label="Toplam Bildirim" value={data.data.total_reports} />
          <Stat label="Red Sayısı" value={data.data.rejected_count} danger />
          <Stat label="Puan" value={data.data.points} />
          <Stat label="Seviye" value={data.data.level} />
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value, danger }: { label: string; value: number; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-gray-100 last:border-0">
      <span className="text-xs text-gray-500">{label}</span>
      <span className={`text-sm font-semibold ${danger ? 'text-danger' : 'text-gray-900'}`}>{value}</span>
    </div>
  );
}
```

- [ ] **Step 3: Create ModerationPage**

```tsx
// packages/admin/src/pages/ModerationPage.tsx
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import {
  getModerationQueue, approveReport, rejectReport, resolveReport, editReportDescription,
} from '@/lib/api';
import { ReportCard } from '@/components/moderation/ReportCard';
import { UserHistoryPanel } from '@/components/moderation/UserHistoryPanel';

const CITIES = [
  { id: '', label: 'Tüm Şehirler' },
  { id: 'adana-id', label: 'Adana' },
  { id: 'mersin-id', label: 'Mersin' },
  { id: 'osmaniye-id', label: 'Osmaniye' },
];

export default function ModerationPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [cityId, setCityId] = useState('');
  const [page, setPage] = useState(0);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation-queue', cityId, page],
    queryFn: () => getModerationQueue(user!.token, cityId || undefined, page),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['moderation-queue'] });

  const approveMutation = useMutation({
    mutationFn: (id: string) => approveReport(user!.token, id),
    onSuccess: invalidate,
  });
  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectReport(user!.token, id, reason),
    onSuccess: invalidate,
  });
  const resolveMutation = useMutation({
    mutationFn: (id: string) => resolveReport(user!.token, id),
    onSuccess: invalidate,
  });
  const editMutation = useMutation({
    mutationFn: ({ id, description }: { id: string; description: string }) =>
      editReportDescription(user!.token, id, description),
    onSuccess: invalidate,
  });

  const isMutating = approveMutation.isPending || rejectMutation.isPending ||
    resolveMutation.isPending || editMutation.isPending;

  return (
    <div className="flex gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">
            🛠️ Moderasyon Kuyruğu
            {data && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({data.data.length} bekleyen)
              </span>
            )}
          </h1>
          <select
            value={cityId}
            onChange={(e) => { setCityId(e.target.value); setPage(0); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>

        {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
        {error && <p className="text-red-500 text-sm">Hata: {String(error)}</p>}

        <div className="flex flex-col gap-3">
          {data?.data.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              disabled={isMutating}
              onApprove={(id) => approveMutation.mutate(id)}
              onReject={(id, reason) => rejectMutation.mutate({ id, reason })}
              onResolve={(id) => resolveMutation.mutate(id)}
              onEdit={(id, description) => editMutation.mutate({ id, description })}
              onSelectUser={setSelectedUserId}
            />
          ))}
          {data?.data.length === 0 && !isLoading && (
            <div className="text-center py-12 text-gray-400 text-sm">
              Bekleyen bildirim yok 🎉
            </div>
          )}
        </div>

        {(data?.data.length === 20 || page > 0) && (
          <div className="flex justify-center gap-3 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50"
            >
              ← Önceki
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!data || data.data.length < 20}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50"
            >
              Sonraki →
            </button>
          </div>
        )}
      </div>

      {selectedUserId && (
        <UserHistoryPanel
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </div>
  );
}
```

**Note:** The `CITIES` array uses placeholder IDs. After running migration 003 and seeding, replace them with actual city UUIDs from the database. Or fetch cities dynamically from `/admin/cities`.

- [ ] **Step 4: Verify in browser**

```bash
cd packages/admin && npm run dev
```

Log in → Moderasyon Kuyruğu sayfası açılmalı. Bekleyen bildirimleri listele, onayla/reddet butonlarını dene.

- [ ] **Step 5: Commit**

```bash
git add packages/admin/src/
git commit -m "feat: moderation page with queue, report cards, action buttons, user history panel"
```

---

### Task 6: Dashboard page

**Files:**
- Modify: `packages/admin/src/pages/DashboardPage.tsx` (replace stub)
- Create: `packages/admin/src/components/dashboard/StatsCards.tsx`
- Create: `packages/admin/src/components/dashboard/TrendChart.tsx`
- Create: `packages/admin/src/components/dashboard/CategoryChart.tsx`
- Create: `packages/admin/src/components/dashboard/DistrictScorecard.tsx`

- [ ] **Step 1: Create StatsCards**

```tsx
// packages/admin/src/components/dashboard/StatsCards.tsx
import type { StatsOverview } from '@/lib/api';

export function StatsCards({ stats }: { stats: StatsOverview }) {
  const cards = [
    { label: 'Toplam', value: stats.total, color: 'text-gray-900' },
    { label: 'Bekleyen', value: stats.pending, color: 'text-yellow-600' },
    { label: 'Onaylanan', value: stats.approved, color: 'text-green-600' },
    { label: 'Reddedilen', value: stats.rejected, color: 'text-red-600' },
  ];
  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">{card.label}</p>
          <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create TrendChart**

```tsx
// packages/admin/src/components/dashboard/TrendChart.tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { TrendPoint } from '@/lib/api';

export function TrendChart({ data }: { data: TrendPoint[] }) {
  const formatted = data.map((d) => ({
    date: new Date(d.date).toLocaleDateString('tr-TR', { month: 'short', day: 'numeric' }),
    count: Number(d.count),
  }));

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Günlük Bildirim Sayısı (Son 30 Gün)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
          <Tooltip />
          <Line type="monotone" dataKey="count" stroke="#4f8ef7" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 3: Create CategoryChart**

```tsx
// packages/admin/src/components/dashboard/CategoryChart.tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { CategoryPoint } from '@/lib/api';

export function CategoryChart({ data }: { data: CategoryPoint[] }) {
  const formatted = data.map((d) => ({ name: d.category_name, count: Number(d.count) }));
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Kategori Dağılımı</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={formatted} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
          <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={80} />
          <Tooltip />
          <Bar dataKey="count" fill="#4f8ef7" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **Step 4: Create DistrictScorecard**

The scorecards endpoint already exists at `/scorecards`. Call it directly (no auth needed — it's the existing public endpoint).

```tsx
// packages/admin/src/components/dashboard/DistrictScorecard.tsx
import { useQuery } from '@tanstack/react-query';

interface Scorecard {
  district_name: string;
  total_reports: number;
  resolved_count: number;
  resolution_rate: number;
  avg_days_to_resolve: number | null;
}

const API_URL = import.meta.env.VITE_API_URL as string;

export function DistrictScorecard({ cityId }: { cityId?: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ['scorecards', cityId],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/scorecards${cityId ? `?city_id=${cityId}` : ''}`);
      return res.json() as Promise<Scorecard[]>;
    },
  });

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">İlçe Karnesi</h3>
      {isLoading ? (
        <p className="text-xs text-gray-400">Yükleniyor...</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-gray-400 border-b border-gray-100">
              <th className="text-left py-2">İlçe</th>
              <th className="text-right py-2">Toplam</th>
              <th className="text-right py-2">Çözüm %</th>
              <th className="text-right py-2">Ort. Gün</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((row) => (
              <tr key={row.district_name} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-1.5 font-medium text-gray-800">{row.district_name}</td>
                <td className="py-1.5 text-right text-gray-500">{row.total_reports}</td>
                <td className="py-1.5 text-right font-semibold text-brand">{row.resolution_rate ?? '—'}%</td>
                <td className="py-1.5 text-right text-gray-500">{row.avg_days_to_resolve ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Create DashboardPage**

```tsx
// packages/admin/src/pages/DashboardPage.tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getStats, getStatsTrend, getStatsCategories } from '@/lib/api';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { TrendChart } from '@/components/dashboard/TrendChart';
import { CategoryChart } from '@/components/dashboard/CategoryChart';
import { DistrictScorecard } from '@/components/dashboard/DistrictScorecard';

const CITIES = [
  { id: '', label: 'Tüm Şehirler' },
  { id: 'adana-id', label: 'Adana' },
  { id: 'mersin-id', label: 'Mersin' },
  { id: 'osmaniye-id', label: 'Osmaniye' },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [cityId, setCityId] = useState('');
  const token = user!.token;

  const { data: stats } = useQuery({
    queryKey: ['stats', cityId],
    queryFn: () => getStats(token, cityId || undefined),
  });
  const { data: trend } = useQuery({
    queryKey: ['stats-trend', cityId],
    queryFn: () => getStatsTrend(token, cityId || undefined),
  });
  const { data: categories } = useQuery({
    queryKey: ['stats-categories', cityId],
    queryFn: () => getStatsCategories(token, cityId || undefined),
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">📊 Dashboard</h1>
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        >
          {CITIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
      </div>

      {stats && <StatsCards stats={stats} />}

      <div className="grid grid-cols-2 gap-4">
        {trend?.data && <TrendChart data={trend.data} />}
        {categories?.data && <CategoryChart data={categories.data} />}
      </div>

      <DistrictScorecard cityId={cityId || undefined} />
    </div>
  );
}
```

**Note:** Replace `'adana-id'`, `'mersin-id'`, `'osmaniye-id'` with actual UUIDs from your database. Query them from `/admin/cities` if needed.

- [ ] **Step 6: Verify in browser**

Log in as admin → click Dashboard. Should show stats cards, charts, and district scorecard.

- [ ] **Step 7: Commit**

```bash
git add packages/admin/src/
git commit -m "feat: dashboard page with stats cards, trend chart, category chart, district scorecard"
```

---

### Task 7: Users, Filter Logs, and City Settings pages

**Files:**
- Modify: `packages/admin/src/pages/UsersPage.tsx`
- Create: `packages/admin/src/components/users/UserList.tsx`
- Create: `packages/admin/src/components/users/UserDetail.tsx`
- Modify: `packages/admin/src/pages/FilterLogsPage.tsx`
- Modify: `packages/admin/src/pages/CitySettingsPage.tsx`

- [ ] **Step 1: Create UserList**

```tsx
// packages/admin/src/components/users/UserList.tsx
import type { UserSummary } from '@/lib/api';

interface Props {
  users: UserSummary[];
  onSelect: (user: UserSummary) => void;
}

export function UserList({ users, onSelect }: Props) {
  return (
    <table className="w-full text-sm bg-white rounded-xl border border-gray-200 overflow-hidden">
      <thead className="bg-gray-50 border-b border-gray-200">
        <tr>
          <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Ad</th>
          <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Telefon</th>
          <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Puan</th>
          <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Seviye</th>
          <th className="text-center px-4 py-3 text-xs text-gray-500 font-medium">Durum</th>
          <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Kayıt</th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => (
          <tr
            key={u.id}
            onClick={() => onSelect(u)}
            className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
          >
            <td className="px-4 py-3 font-medium text-gray-900">{u.display_name ?? '—'}</td>
            <td className="px-4 py-3 text-gray-500 font-mono text-xs">
              {u.phone.slice(0, 4) + '***' + u.phone.slice(-2)}
            </td>
            <td className="px-4 py-3 text-right text-gray-700">{u.points}</td>
            <td className="px-4 py-3 text-right text-gray-700">L{u.level}</td>
            <td className="px-4 py-3 text-center">
              {u.is_banned ? (
                <span className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full">Banlı</span>
              ) : (
                <span className="text-xs px-2 py-0.5 bg-green-100 text-green-600 rounded-full">Aktif</span>
              )}
            </td>
            <td className="px-4 py-3 text-right text-xs text-gray-400">
              {new Date(u.created_at).toLocaleDateString('tr-TR')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- [ ] **Step 2: Create UserDetail**

```tsx
// packages/admin/src/components/users/UserDetail.tsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getUserById, banUser } from '@/lib/api';
import type { UserSummary } from '@/lib/api';

export function UserDetail({ user: selectedUser, onClose }: { user: UserSummary; onClose: () => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['user-detail', selectedUser.id],
    queryFn: () => getUserById(user!.token, selectedUser.id),
  });

  const banMutation = useMutation({
    mutationFn: (banned: boolean) => banUser(user!.token, selectedUser.id, banned),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['user-detail', selectedUser.id] });
    },
  });

  const detail = data?.data;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-end z-50">
      <div className="bg-white h-full w-96 flex flex-col shadow-xl overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">{selectedUser.display_name ?? 'Kullanıcı Detayı'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>
        {detail ? (
          <div className="flex-1 p-5 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3">
              <StatBox label="Puan" value={detail.points} />
              <StatBox label="Seviye" value={`L${detail.level}`} />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Rozetler</h3>
              {detail.user_badges.length === 0 ? (
                <p className="text-xs text-gray-400">Henüz rozet yok.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {detail.user_badges.map((ub, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <span>{ub.badges.icon}</span>
                      <span className="font-medium">{ub.badges.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-auto pt-4 border-t border-gray-200">
              {detail.is_banned ? (
                <button
                  onClick={() => banMutation.mutate(false)}
                  disabled={banMutation.isPending}
                  className="w-full py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Banı Kaldır
                </button>
              ) : (
                <button
                  onClick={() => banMutation.mutate(true)}
                  disabled={banMutation.isPending}
                  className="w-full py-2 bg-red-100 text-red-700 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Kullanıcıyı Banla
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="p-5 text-xs text-gray-400">Yükleniyor...</p>
        )}
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
```

- [ ] **Step 3: Create UsersPage**

```tsx
// packages/admin/src/pages/UsersPage.tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getUsers } from '@/lib/api';
import type { UserSummary } from '@/lib/api';
import { UserList } from '@/components/users/UserList';
import { UserDetail } from '@/components/users/UserDetail';

export default function UsersPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [cityId, setCityId] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<UserSummary | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['users', search, cityId, page],
    queryFn: () => getUsers(user!.token, { search: search || undefined, city_id: cityId || undefined, page }),
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-4">👥 Kullanıcı Yönetimi</h1>
      <div className="flex gap-3 mb-4">
        <input
          type="text"
          placeholder="Ad veya telefon ara..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64"
        />
        <select
          value={cityId}
          onChange={(e) => { setCityId(e.target.value); setPage(0); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Tüm Şehirler</option>
          <option value="adana-id">Adana</option>
          <option value="mersin-id">Mersin</option>
          <option value="osmaniye-id">Osmaniye</option>
        </select>
      </div>

      {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
      {data && <UserList users={data.data} onSelect={setSelected} />}

      <div className="flex justify-center gap-3 mt-4">
        <button
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50"
        >
          ← Önceki
        </button>
        <button
          onClick={() => setPage((p) => p + 1)}
          disabled={!data || data.data.length < 20}
          className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50"
        >
          Sonraki →
        </button>
      </div>

      {selected && <UserDetail user={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
```

- [ ] **Step 4: Create FilterLogsPage**

```tsx
// packages/admin/src/pages/FilterLogsPage.tsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getFilterLogs } from '@/lib/api';

export default function FilterLogsPage() {
  const { user } = useAuth();
  const [type, setType] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['filter-logs', type, page],
    queryFn: () => getFilterLogs(user!.token, type || undefined, page),
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-4">🚫 Filtre Kayıtları</h1>
      <div className="mb-4">
        <select
          value={type}
          onChange={(e) => { setType(e.target.value); setPage(0); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Tümü</option>
          <option value="hard_block">Hard Block</option>
          <option value="soft_warn">Soft Warn</option>
        </select>
      </div>

      {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Tür</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Kullanıcı</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">İçerik</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Eşleşen Kelimeler</th>
              <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Tarih</th>
            </tr>
          </thead>
          <tbody>
            {(data?.data ?? []).map((log) => (
              <tr key={log.id} className="border-b border-gray-100">
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    log.filter_type === 'hard_block'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {log.filter_type === 'hard_block' ? 'Hard Block' : 'Soft Warn'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">
                  {log.users?.display_name ?? '—'}
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{log.content}</td>
                <td className="px-4 py-3 text-xs">
                  {log.matched_words.map((w) => (
                    <span key={w} className="inline-block bg-gray-100 text-gray-600 rounded px-1 mr-1">{w}</span>
                  ))}
                </td>
                <td className="px-4 py-3 text-right text-xs text-gray-400">
                  {new Date(log.created_at).toLocaleDateString('tr-TR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center gap-3 mt-4">
        <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50">← Önceki</button>
        <button onClick={() => setPage((p) => p + 1)} disabled={!data || data.data.length < 20} className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50">Sonraki →</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create CitySettingsPage**

```tsx
// packages/admin/src/pages/CitySettingsPage.tsx
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getCities, toggleCity } from '@/lib/api';

export default function CitySettingsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['cities-admin'],
    queryFn: () => getCities(user!.token),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      toggleCity(user!.token, id, is_active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cities-admin'] }),
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-4">🏙️ Şehir Ayarları</h1>
      {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
      <div className="flex flex-col gap-3">
        {(data?.data ?? []).map((city) => (
          <div key={city.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{city.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">{city.is_active ? 'Aktif' : 'Pasif'}</p>
            </div>
            <button
              onClick={() => toggleMutation.mutate({ id: city.id, is_active: !city.is_active })}
              disabled={toggleMutation.isPending}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                city.is_active ? 'bg-brand' : 'bg-gray-300'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                city.is_active ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Verify all pages in browser**

```bash
cd packages/admin && npm run dev
```

Test each page:
- `/moderation` — queue with cards
- `/dashboard` — charts and stats
- `/users` — user list, click row for detail + ban/unban
- `/filter-logs` — log table with type filter
- `/city-settings` — toggle switches

- [ ] **Step 7: Run tests**

```bash
cd packages/admin && npm test
```

Expected: All 4 tests pass.

- [ ] **Step 8: Commit**

```bash
git add packages/admin/src/
git commit -m "feat: users, filter logs, city settings pages — admin panel complete"
```
