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
