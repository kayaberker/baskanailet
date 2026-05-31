export interface City { id: string; name: string; is_active: boolean; }
export interface CityRef { name: string; }
export interface Category { id: string; name: string; icon: string; color: string; }
export interface Badge { id: string; name: string; description: string; icon: string; }
export interface UserBadge { id: string; badge_id: string; earned_at: string; badges: Badge; }

export interface Report {
  id: string;
  title: string;
  status: 'pending' | 'approved' | 'rejected' | 'resolved';
  address_text: string | null;
  lat: number;
  lng: number;
  created_at: string;
  support_count: number;
  categories: { icon: string; name: string; color: string } | null;
  cities: CityRef | null;
  incidents: { report_count: number } | null;
}

export interface CitizenUser {
  id: string;
  phone: string;
  display_name: string | null;
  city_id: string | null;
  points: number;
  level: number;
  cities: CityRef | null;
}

export interface LeaderboardEntry {
  id: string;
  display_name: string | null;
  points: number;
  cities: CityRef | null;
}
