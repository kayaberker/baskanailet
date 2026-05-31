import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import {
  getModerationQueue, approveReport, rejectReport, resolveReport, editReportDescription,
} from '@/lib/api';
import { ReportCard } from '@/components/moderation/ReportCard';
import { UserHistoryPanel } from '@/components/moderation/UserHistoryPanel';

const CITIES = [
  { id: '', label: 'Tüm Şehirler' },
  { id: 'adana-id', label: 'Adana' },
  { id: 'mersin-id', label: 'Mersin' },
  { id: 'osmaniye-id', label: 'Osmaniye' },
];

export default function ModerationPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [cityId, setCityId] = useState('');
  const [page, setPage] = useState(0);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['moderation-queue', cityId, page],
    queryFn: () => getModerationQueue(user!.token, cityId || undefined, page),
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['moderation-queue'] });

  const approveMutation = useMutation({
    mutationFn: (id: string) => approveReport(user!.token, id),
    onSuccess: invalidate,
  });
  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectReport(user!.token, id, reason),
    onSuccess: invalidate,
  });
  const resolveMutation = useMutation({
    mutationFn: (id: string) => resolveReport(user!.token, id),
    onSuccess: invalidate,
  });
  const editMutation = useMutation({
    mutationFn: ({ id, description }: { id: string; description: string }) =>
      editReportDescription(user!.token, id, description),
    onSuccess: invalidate,
  });

  const isMutating = approveMutation.isPending || rejectMutation.isPending ||
    resolveMutation.isPending || editMutation.isPending;

  return (
    <div className="flex gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">
            🛠️ Moderasyon Kuyruğu
            {data && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({data.data.length} bekleyen)
              </span>
            )}
          </h1>
          <select
            value={cityId}
            onChange={(e) => { setCityId(e.target.value); setPage(0); }}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
          >
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>

        {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
        {error && <p className="text-red-500 text-sm">Hata: {String(error)}</p>}

        <div className="flex flex-col gap-3">
          {data?.data.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              disabled={isMutating}
              onApprove={(id) => approveMutation.mutate(id)}
              onReject={(id, reason) => rejectMutation.mutate({ id, reason })}
              onResolve={(id) => resolveMutation.mutate(id)}
              onEdit={(id, description) => editMutation.mutate({ id, description })}
              onSelectUser={setSelectedUserId}
            />
          ))}
          {data?.data.length === 0 && !isLoading && (
            <div className="text-center py-12 text-gray-400 text-sm">
              Bekleyen bildirim yok 🎉
            </div>
          )}
        </div>

        {(data?.data.length === 20 || page > 0) && (
          <div className="flex justify-center gap-3 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50"
            >
              ← Önceki
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!data || data.data.length < 20}
              className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50"
            >
              Sonraki →
            </button>
          </div>
        )}
      </div>

      {selectedUserId && (
        <UserHistoryPanel
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </div>
  );
}
