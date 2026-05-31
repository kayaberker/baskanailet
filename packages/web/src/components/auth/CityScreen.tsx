import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface Props { token: string; onSelected: () => void; }

export default function CityScreen({ token, onSelected }: Props) {
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);
  const { data } = useQuery({ queryKey: ['cities'], queryFn: api.getCities });
  const cities = data?.data ?? [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    await api.updateCity(token, selected);
    onSelected();
    setLoading(false);
  }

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
      <button type="submit" disabled={!selected || loading} className="bg-brand text-white py-3.5 rounded-lg font-bold disabled:opacity-50">
        {loading ? 'Kaydediliyor...' : 'Devam Et'}
      </button>
    </form>
  );
}
