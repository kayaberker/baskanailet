import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export default function Hero() {
  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: api.getStats,
    staleTime: 60_000,
  });

  return (
    <section className="px-6 py-12 text-center bg-[radial-gradient(ellipse_at_top,#2d1b4e_0%,#1a1a2e_60%)]">
      <span className="inline-block bg-brand/10 border border-brand/30 text-brand text-[10px] tracking-widest px-3 py-1 rounded-full mb-4">
        ADANA · MERSİN · OSMANİYE
      </span>
      <h1 className="text-white text-3xl font-black leading-tight mb-3">
        Sorununu Bildir,<br />
        <span className="text-brand">Sesi Duyulsun.</span>
      </h1>
      <p className="text-[#8888aa] text-sm mb-7 leading-relaxed">
        Mahallenizin sorunlarını fotoğraflayın,<br />biz yetkililere iletiyoruz.
      </p>
      <Link to="/login" className="inline-block bg-brand text-white px-8 py-3.5 rounded-lg text-base font-black shadow-[0_4px_20px_rgba(231,76,60,0.4)] hover:bg-red-700 transition-colors">
        📱 Hemen Başla
      </Link>
      <div className="mt-8 flex justify-center gap-8">
        {[
          { value: stats?.total_reports ?? '—', label: 'Bildirim' },
          { value: stats ? (stats.total_reports > 0 ? `%${Math.round((stats.resolved_count / stats.total_reports) * 100)}` : '%0') : '—', label: 'Çözüldü' },
          { value: stats?.city_count ?? 3, label: 'Şehir' },
        ].map((s) => (
          <div key={s.label} className="text-center">
            <div className="text-brand text-xl font-black">{s.value}</div>
            <div className="text-[#444] text-[10px] mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
