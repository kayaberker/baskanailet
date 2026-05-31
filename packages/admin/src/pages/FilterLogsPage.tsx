import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getFilterLogs } from '@/lib/api';

export default function FilterLogsPage() {
  const { user } = useAuth();
  const [type, setType] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['filter-logs', type, page],
    queryFn: () => getFilterLogs(user!.token, type || undefined, page),
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-4">🚫 Filtre Kayıtları</h1>
      <div className="mb-4">
        <select
          value={type}
          onChange={(e) => { setType(e.target.value); setPage(0); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Tümü</option>
          <option value="hard_block">Hard Block</option>
          <option value="soft_warn">Soft Warn</option>
        </select>
      </div>

      {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Tür</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Kullanıcı</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">İçerik</th>
              <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Eşleşen Kelimeler</th>
              <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Tarih</th>
            </tr>
          </thead>
          <tbody>
            {(data?.data ?? []).map((log) => (
              <tr key={log.id} className="border-b border-gray-100">
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    log.filter_type === 'hard_block'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {log.filter_type === 'hard_block' ? 'Hard Block' : 'Soft Warn'}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs">
                  {log.users?.display_name ?? '—'}
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">{log.content}</td>
                <td className="px-4 py-3 text-xs">
                  {log.matched_words.map((w) => (
                    <span key={w} className="inline-block bg-gray-100 text-gray-600 rounded px-1 mr-1">{w}</span>
                  ))}
                </td>
                <td className="px-4 py-3 text-right text-xs text-gray-400">
                  {new Date(log.created_at).toLocaleDateString('tr-TR')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-center gap-3 mt-4">
        <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50">← Önceki</button>
        <button onClick={() => setPage((p) => p + 1)} disabled={!data || data.data.length < 20} className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-50">Sonraki →</button>
      </div>
    </div>
  );
}
