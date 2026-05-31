import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface Props { token: string; onSelected: (cityId: string) => void; }

export default function CityScreen({ token, onSelected }: Props) {
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { data, isLoading: citiesLoading, isError: citiesError } = useQuery({ queryKey: ['cities'], queryFn: api.getCities });
  const cities = data?.data ?? [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setError('');
    setLoading(true);
    try {
      await api.updateCity(token, selected);
      onSelected(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şehir kaydedilemedi, tekrar deneyin');
    } finally {
      setLoading(false);
    }
  }

  if (citiesLoading) return <div className="text-[#888] text-sm text-center py-4">Şehirler yükleniyor...</div>;
  if (citiesError) return <div className="text-brand text-sm text-center py-4">Şehirler yüklenemedi. Sayfayı yenileyin.</div>;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h2 className="text-white text-xl font-bold">Şehrinizi Seçin</h2>
      <p className="text-[#888] text-sm">Pilot şehirlerimizden birini seçin.</p>
      <div className="flex flex-col gap-2">
        {cities.map((city) => (
          <button
            key={city.id} type="button"
            onClick={() => setSelected(city.id)}
            className={`py-3.5 px-4 rounded-lg border font-semibold text-left transition-colors ${selected === city.id ? 'bg-brand border-brand text-white' : 'bg-dark-card border-dark-border text-[#aaa]'}`}
          >
            {city.name}
          </button>
        ))}
      </div>
      {error && <p className="text-brand text-sm">{error}</p>}
      <button type="submit" disabled={!selected || loading} className="bg-brand text-white py-3.5 rounded-lg font-bold disabled:opacity-50">
        {loading ? 'Kaydediliyor...' : 'Devam Et'}
      </button>
    </form>
  );
}
