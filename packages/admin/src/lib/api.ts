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

export const getStats = (token: string, city_id?: string) =>
  apiFetch<StatsOverview>(`/admin/stats${city_id ? `?city_id=${city_id}` : ''}`, token);

export const getStatsTrend = (token: string, city_id?: string, days = 30) =>
  apiFetch<{ data: TrendPoint[] }>(`/admin/stats/trend?days=${days}${city_id ? `&city_id=${city_id}` : ''}`, token);

export const getStatsCategories = (token: string, city_id?: string) =>
  apiFetch<{ data: CategoryPoint[] }>(`/admin/stats/categories${city_id ? `?city_id=${city_id}` : ''}`, token);

export const getUsers = (token: string, params: { city_id?: string; search?: string; page?: number }) => {
  const q = new URLSearchParams();
  if (params.city_id) q.set('city_id', params.city_id);
  if (params.search) q.set('search', params.search);
  if (params.page !== undefined) q.set('page', String(params.page));
  return apiFetch<{ data: UserSummary[] }>(`/admin/users?${q}`, token);
};

export const getUserById = (token: string, id: string) =>
  apiFetch<{ data: UserSummary & { user_badges: { badges: { name: string; icon: string; description: string } }[] } }>(`/admin/users/${id}`, token);

export const banUser = (token: string, id: string, banned: boolean) =>
  apiFetch<{ success: boolean }>(`/admin/users/${id}/ban`, token, {
    method: 'PATCH', body: JSON.stringify({ banned }),
  });

export const getFilterLogs = (token: string, type?: string, page = 0) =>
  apiFetch<{ data: FilterLog[] }>(`/admin/filter-logs?page=${page}${type ? `&type=${type}` : ''}`, token);

export const getCities = (token: string) =>
  apiFetch<{ data: City[] }>('/admin/cities', token);

export const toggleCity = (token: string, id: string, is_active: boolean) =>
  apiFetch<{ success: boolean }>(`/admin/cities/${id}`, token, {
    method: 'PATCH', body: JSON.stringify({ is_active }),
  });
