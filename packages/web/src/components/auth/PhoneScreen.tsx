import { useState } from 'react';
import { api } from '@/lib/api';

interface Props { onSent: (phone: string) => void; }

export default function PhoneScreen({ onSent }: Props) {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.sendOtp(phone);
      onSent(phone);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h2 className="text-white text-xl font-bold">Telefon Numaranız</h2>
      <p className="text-[#888] text-sm">SMS ile doğrulama kodu gönderilecek.</p>
      <input
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="05XX XXX XX XX"
        className="bg-dark-card border border-dark-border rounded-lg px-4 py-3 text-white text-base placeholder-[#444] focus:outline-none focus:border-brand"
        required
      />
      {error && <p className="text-brand text-sm">{error}</p>}
      <button type="submit" disabled={loading} className="bg-brand text-white py-3.5 rounded-lg font-bold text-base disabled:opacity-50">
        {loading ? 'Gönderiliyor...' : 'Kod Gönder'}
      </button>
    </form>
  );
}
