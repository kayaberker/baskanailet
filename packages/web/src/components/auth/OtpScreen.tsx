import { useState } from 'react';
import { api } from '@/lib/api';

interface Props { phone: string; onVerified: (token: string, isNewUser: boolean) => void; onBack: () => void; }

export default function OtpScreen({ phone, onVerified, onBack }: Props) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { token, isNewUser } = await api.verifyOtp(phone, code);
      onVerified(token, isNewUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Hata oluştu');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="text-[#888] text-sm text-left">← Geri</button>
      <h2 className="text-white text-xl font-bold">Doğrulama Kodu</h2>
      <p className="text-[#888] text-sm">{phone} numarasına gönderildi.</p>
      <input
        type="text"
        inputMode="numeric"
        pattern="\d{6}"
        maxLength={6}
        autoComplete="one-time-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="6 haneli kod"
        className="bg-dark-card border border-dark-border rounded-lg px-4 py-3 text-white text-xl text-center tracking-[0.5em] placeholder-[#444] focus:outline-none focus:border-brand"
        required
      />
      {error && <p className="text-brand text-sm">{error}</p>}
      <button type="submit" disabled={loading || code.length !== 6} className="bg-brand text-white py-3.5 rounded-lg font-bold text-base disabled:opacity-50">
        {loading ? 'Doğrulanıyor...' : 'Giriş Yap'}
      </button>
    </form>
  );
}
