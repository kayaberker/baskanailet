import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { getCities, toggleCity } from '@/lib/api';

export default function CitySettingsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['cities-admin'],
    queryFn: () => getCities(user!.token),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      toggleCity(user!.token, id, is_active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cities-admin'] }),
  });

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-900 mb-4">🏙️ Şehir Ayarları</h1>
      {isLoading && <p className="text-gray-400 text-sm">Yükleniyor...</p>}
      <div className="flex flex-col gap-3">
        {(data?.data ?? []).map((city) => (
          <div key={city.id} className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{city.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">{city.is_active ? 'Aktif' : 'Pasif'}</p>
            </div>
            <button
              onClick={() => toggleMutation.mutate({ id: city.id, is_active: !city.is_active })}
              disabled={toggleMutation.isPending && toggleMutation.variables?.id === city.id}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${
                city.is_active ? 'bg-brand' : 'bg-gray-300'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                city.is_active ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
