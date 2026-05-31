import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getUsers } from '@/lib/api';
import type { UserSummary } from '@/lib/api';
import { UserList } from '@/components/users/UserList';
import { UserDetail } from '@/components/users/UserDetail';

export default function UsersPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [cityId, setCityId] = useState('');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<UserSummary | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['users', search, cityId, page],
    queryFn: () => getUsers(user!.token, { search: search || undefined, city_id: cityId || undefined, page }),
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-4">👥 Kullanıcı Yönetimi</h1>
      <div className="flex gap-3 mb-4">
        <input
          type="text"
          placeholder="Ad veya telefon ara..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64"
        />
        <select
          value={cityId}
          onChange={(e) => { setCityId(e.target.value); setPage(0); }}
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Tüm Şehirler</option>
          <option value="adana-id">Adana</option>
          <option value="mersin-id">Mersin</option>
          <option value="osmaniye-id">Osmaniye</option>
        </select>
      </div>

      {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
      {data && <UserList users={data.data} onSelect={setSelected} />}

      <div className="flex justify-center gap-3 mt-4">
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

      {selected && <UserDetail user={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
