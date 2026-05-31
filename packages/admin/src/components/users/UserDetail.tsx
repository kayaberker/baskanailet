import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getUserById, banUser } from '@/lib/api';
import type { UserSummary } from '@/lib/api';

export function UserDetail({ user: selectedUser, onClose }: { user: UserSummary; onClose: () => void }) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['user-detail', selectedUser.id],
    queryFn: () => getUserById(user!.token, selectedUser.id),
  });

  const banMutation = useMutation({
    mutationFn: (banned: boolean) => banUser(user!.token, selectedUser.id, banned),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['user-detail', selectedUser.id] });
    },
  });

  const detail = data?.data;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-end z-50">
      <div className="bg-white h-full w-96 flex flex-col shadow-xl overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900">{selectedUser.display_name ?? 'Kullanıcı Detayı'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>
        {detail ? (
          <div className="flex-1 p-5 flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3">
              <StatBox label="Puan" value={detail.points} />
              <StatBox label="Seviye" value={`L${detail.level}`} />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">Rozetler</h3>
              {detail.user_badges.length === 0 ? (
                <p className="text-xs text-gray-400">Henüz rozet yok.</p>
              ) : (
                <div className="flex flex-col gap-1">
                  {detail.user_badges.map((ub, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <span>{ub.badges.icon}</span>
                      <span className="font-medium">{ub.badges.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-auto pt-4 border-t border-gray-200">
              {detail.is_banned ? (
                <button
                  onClick={() => banMutation.mutate(false)}
                  disabled={banMutation.isPending}
                  className="w-full py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Banı Kaldır
                </button>
              ) : (
                <button
                  onClick={() => banMutation.mutate(true)}
                  disabled={banMutation.isPending}
                  className="w-full py-2 bg-red-100 text-red-700 rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  Kullanıcıyı Banla
                </button>
              )}
            </div>
          </div>
        ) : (
          <p className="p-5 text-xs text-gray-400">Yükleniyor...</p>
        )}
      </div>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3 text-center">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}
