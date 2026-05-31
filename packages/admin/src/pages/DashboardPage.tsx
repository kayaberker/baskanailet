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
