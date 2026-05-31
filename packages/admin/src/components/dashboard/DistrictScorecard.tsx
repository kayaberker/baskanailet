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
      if (!res.ok) throw new Error(`Scorecards fetch failed: ${res.status}`);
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
