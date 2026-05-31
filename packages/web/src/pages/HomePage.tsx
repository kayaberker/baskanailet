import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import ReportCard from '@/components/app/ReportCard';

export default function HomePage() {
  const { user } = useAuth();
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.token],
    queryFn: () => api.getProfile(user!.token),
    enabled: !!user,
  });
  const { data: feed, isLoading, isError } = useQuery({
    queryKey: ['reports', user?.token, profile?.user.city_id],
    queryFn: () => api.getReports(user!.token, profile?.user.city_id ?? undefined),
    enabled: !!user && !!profile,
  });

  const displayName = profile?.user.display_name ?? profile?.user.phone ?? '';
  const stats = [
    { label: 'Bildirimim', value: profile?.reports.length ?? 0 },
    { label: 'Puanım', value: profile?.user.points ?? 0 },
    { label: 'Rozetim', value: profile?.badges.length ?? 0 },
  ];

  return (
    <div className="px-4 pt-6 pb-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-5">
        <div>
          <p className="text-[#666] text-xs">Merhaba,</p>
          <p className="text-white font-bold text-lg">{displayName} 👋</p>
        </div>
        <div className="text-[#444] text-xs">{profile?.user.cities?.name}</div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2.5 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="bg-dark-card border border-dark-border rounded-xl py-3 text-center">
            <p className="text-brand text-xl font-black">{s.value}</p>
            <p className="text-[#555] text-[10px] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Feed header */}
      <p className="text-[#aaa] text-[10px] tracking-widest mb-3">MAHALLEMDEKİ SORUNLAR</p>

      {/* Feed */}
      {isError ? (
        <p className="text-brand text-sm text-center py-8">Bildirimler yüklenemedi. Lütfen tekrar deneyin.</p>
      ) : isLoading ? (
        <p className="text-[#444] text-sm text-center py-8">Yükleniyor...</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {(feed?.data ?? []).map((r) => <ReportCard key={r.id} report={r} />)}
          {(feed?.data.length ?? 0) === 0 && (
            <p className="text-[#444] text-sm text-center py-8">Henüz bildirim yok.</p>
          )}
        </div>
      )}
    </div>
  );
}
