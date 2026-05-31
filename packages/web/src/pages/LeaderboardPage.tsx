import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [cityId, setCityId] = useState('');
  const { data: cities } = useQuery({ queryKey: ['cities'], queryFn: api.getCities });
  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard', cityId],
    queryFn: () => api.getLeaderboard(user!.token, cityId || undefined),
    enabled: !!user,
  });

  return (
    <div className="px-4 py-6 pb-24">
      <h1 className="text-white text-xl font-bold mb-4">🏆 Sıralama</h1>
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        <button onClick={() => setCityId('')}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold flex-shrink-0 ${!cityId ? 'bg-brand text-white' : 'bg-dark-card text-[#aaa] border border-dark-border'}`}>
          Tümü
        </button>
        {(cities?.data ?? []).map((c) => (
          <button key={c.id} onClick={() => setCityId(c.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold flex-shrink-0 ${cityId === c.id ? 'bg-brand text-white' : 'bg-dark-card text-[#aaa] border border-dark-border'}`}>
            {c.name}
          </button>
        ))}
      </div>
      {isLoading ? (
        <p className="text-[#444] text-center py-8">Yükleniyor...</p>
      ) : (
        <div className="flex flex-col gap-2">
          {(data?.data ?? []).map((entry, i) => (
            <div key={entry.id} className="bg-dark-card border border-dark-border rounded-xl px-4 py-3 flex items-center gap-3">
              <span className={`text-sm font-black w-6 text-center ${i === 0 ? 'text-yellow-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-[#444]'}`}>
                {i + 1}
              </span>
              <div className="w-9 h-9 bg-brand rounded-full flex items-center justify-center text-white font-black text-sm flex-shrink-0">
                {(entry.display_name ?? String(i + 1))[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-semibold truncate">{entry.display_name ?? 'Vatandaş'}</p>
                <p className="text-[#555] text-xs">{entry.cities?.name}</p>
              </div>
              <span className="text-brand font-black text-sm">{entry.points} pt</span>
            </div>
          ))}
          {(data?.data.length ?? 0) === 0 && (
            <p className="text-[#444] text-sm text-center py-8">Henüz sıralama yok.</p>
          )}
        </div>
      )}
    </div>
  );
}
