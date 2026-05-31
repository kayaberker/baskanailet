const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
import type { Report, City, CitizenUser, UserBadge, LeaderboardEntry } from './types';

async function apiFetch<T>(path: string, token: string | null, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${API_URL}${path}`, { ...options, headers: { ...headers, ...options?.headers } });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  sendOtp: (phone: string) =>
    apiFetch<{ message: string }>('/auth/send-otp', null, { method: 'POST', body: JSON.stringify({ phone }) }),

  verifyOtp: (phone: string, code: string) =>
    apiFetch<{ token: string; isNewUser: boolean }>('/auth/verify-otp', null, { method: 'POST', body: JSON.stringify({ phone, code }) }),

  updateCity: (token: string, cityId: string) =>
    apiFetch<{ success: boolean }>('/profile/city', token, { method: 'PATCH', body: JSON.stringify({ city_id: cityId }) }),

  getReports: (token: string, cityId?: string) =>
    apiFetch<{ data: Report[] }>(`/reports${cityId ? `?city_id=${cityId}` : ''}`, token),

  getMapReports: (token: string, cityId: string) =>
    apiFetch<{ data: Report[] }>(`/reports/map?city_id=${cityId}`, token),

  submitReport: (token: string, body: FormData | Record<string, unknown>) => {
    const isFormData = body instanceof FormData;
    const customHeaders: Record<string, string> = {};
    if (token) customHeaders['Authorization'] = `Bearer ${token}`;
    // Do NOT set Content-Type for FormData (browser sets it with boundary)
    if (!isFormData) customHeaders['Content-Type'] = 'application/json';
    return fetch(`${API_URL}/reports`, {
      method: 'POST',
      headers: customHeaders,
      body: isFormData ? body : JSON.stringify(body),
    }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }
      return res.json() as Promise<{ id: string }>;
    });
  },

  supportReport: (token: string, reportId: string) =>
    apiFetch<{ success: boolean }>(`/reports/${reportId}/support`, token, { method: 'POST' }),

  getProfile: (token: string) =>
    apiFetch<{ user: CitizenUser; badges: UserBadge[]; reports: Report[] }>('/profile/me', token),

  getLeaderboard: (token: string, cityId?: string) =>
    apiFetch<{ data: LeaderboardEntry[] }>(`/leaderboard${cityId ? `?city_id=${cityId}` : ''}`, token),

  getCities: () =>
    apiFetch<{ data: City[] }>('/cities', null),

  getStats: () =>
    apiFetch<{ total_reports: number; resolved_count: number; city_count: number }>('/stats/public', null),

  linkPhone: (token: string, phone: string, code: string) =>
    apiFetch<{ success: boolean; token: string }>('/auth/link-phone', token, { method: 'PATCH', body: JSON.stringify({ phone, code }) }),
};
