import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import ReportCard from '@/components/app/ReportCard';

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['profile', user?.token],
    queryFn: () => api.getProfile(user!.token),
    enabled: !!user,
  });

  if (isLoading) return <div className="flex items-center justify-center min-h-[60vh] text-[#444]">Yükleniyor...</div>;

  const u = data?.user;
  const initial = (u?.display_name ?? u?.phone ?? '?')[0]?.toUpperCase();

  return (
    <div className="px-4 py-6 pb-24">
      {/* Avatar + info */}
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 bg-brand rounded-full flex items-center justify-center text-white text-2xl font-black flex-shrink-0">
          {initial}
        </div>
        <div>
          <p className="text-white font-bold text-lg">{u?.display_name ?? 'Vatandaş'}</p>
          <p className="text-[#666] text-sm">{u?.cities?.name}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2.5 mb-6">
        {[
          { label: 'Bildirim', value: data?.reports.length ?? 0 },
          { label: 'Puan', value: u?.points ?? 0 },
          { label: 'Rozet', value: data?.badges.length ?? 0 },
        ].map((s) => (
          <div key={s.label} className="bg-dark-card border border-dark-border rounded-xl py-3 text-center">
            <p className="text-brand text-xl font-black">{s.value}</p>
            <p className="text-[#555] text-[10px] mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Badges */}
      {(data?.badges.length ?? 0) > 0 && (
        <div className="mb-6">
          <p className="text-[#aaa] text-[10px] tracking-widest mb-3">ROZETLERİM</p>
          <div className="flex flex-wrap gap-2">
            {data?.badges.map((b) => (
              <div key={b.id} className="bg-dark-card border border-dark-border rounded-xl px-3 py-2 flex items-center gap-2">
                <span className="text-lg">{b.badges.icon}</span>
                <span className="text-white text-xs font-semibold">{b.badges.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Reports */}
      <p className="text-[#aaa] text-[10px] tracking-widest mb-3">BİLDİRİMLERİM</p>
      <div className="flex flex-col gap-2.5 mb-6">
        {(data?.reports ?? []).map((r) => <ReportCard key={r.id} report={r} />)}
        {(data?.reports.length ?? 0) === 0 && (
          <p className="text-[#444] text-sm text-center py-4">Henüz bildirim yok.</p>
        )}
      </div>

      <button onClick={() => signOut()} className="w-full py-3 rounded-xl border border-dark-border text-[#666] text-sm font-semibold">
        Çıkış Yap
      </button>
    </div>
  );
}
