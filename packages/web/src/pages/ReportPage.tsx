import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { api } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Category } from '@/lib/types';

export default function ReportPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [photo, setPhoto] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: cats } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await supabase.from('categories').select('*');
      return (data ?? []) as Category[];
    },
  });

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Görsel çok büyük (max 5MB)'); return; }
    const reader = new FileReader();
    reader.onload = () => setPhoto((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  }

  function getLocation() {
    if (!navigator.geolocation) { setError('Konum alınamadı — tarayıcınız desteklemiyor.'); return; }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
          const data = await res.json();
          setLocation({ lat, lng, address: data.display_name ?? `${lat.toFixed(4)}, ${lng.toFixed(4)}` });
        } catch {
          setLocation({ lat, lng, address: `${lat.toFixed(4)}, ${lng.toFixed(4)}` });
        }
      },
      () => setError('Konum alınamadı. Lütfen konum iznini etkinleştirin.')
    );
  }

  function startVoice() {
    type SR = typeof SpeechRecognition;
    const W = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR };
    const SpeechRecognitionClass = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!SpeechRecognitionClass) { setError('Tarayıcınız sesli girişi desteklemiyor.'); return; }
    const recognition = new SpeechRecognitionClass();
    recognition.lang = 'tr-TR';
    recognition.onresult = (e: SpeechRecognitionEvent) => setDescription(e.results[0][0].transcript);
    recognition.onerror = () => setError('Sesli giriş başlatılamadı.');
    recognition.start();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!photo) { setError('Fotoğraf zorunlu'); return; }
    if (!location) { setError('Konum zorunlu — "Konumumu Al" butonuna basın'); return; }
    setError('');
    setLoading(true);
    try {
      await api.submitReport(user!.token, {
        title, description, category_id: categoryId,
        lat: location.lat, lng: location.lng, address_text: location.address,
        photo_base64: photo,
      });
      navigate('/app');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bildirim gönderilemedi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-4 py-6 flex flex-col gap-4 pb-24">
      <h1 className="text-white text-xl font-bold mb-2">Yeni Bildirim</h1>

      {/* Photo upload */}
      <div
        onClick={() => fileRef.current?.click()}
        role="button"
        aria-label="Fotoğraf ekle"
        className="bg-dark-card border-2 border-dashed border-dark-border rounded-xl h-40 flex flex-col items-center justify-center gap-2 cursor-pointer">
        {photo
          ? <div className="text-green-400 text-sm font-semibold">✓ Fotoğraf eklendi</div>
          : <><span className="text-4xl">📷</span><span className="text-[#555] text-sm">Fotoğraf çek veya seç</span></>
        }
      </div>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />

      {/* Category */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(cats ?? []).map((c) => (
          <button key={c.id} type="button" onClick={() => setCategoryId(c.id)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm border transition-colors ${categoryId === c.id ? 'bg-brand border-brand text-white' : 'bg-dark-card border-dark-border text-[#aaa]'}`}>
            {c.icon} {c.name}
          </button>
        ))}
      </div>

      {/* Title */}
      <input
        value={title} onChange={(e) => setTitle(e.target.value)}
        placeholder="Kısa başlık yazın..." maxLength={200}
        className="bg-dark-card border border-dark-border rounded-lg px-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-brand"
        required />

      {/* Description + voice */}
      <div className="relative">
        <textarea value={description} onChange={(e) => setDescription(e.target.value)}
          placeholder="Açıklama (isteğe bağlı)..." rows={3}
          className="w-full bg-dark-card border border-dark-border rounded-lg px-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-brand resize-none pr-12" />
        <button type="button" onClick={startVoice}
          aria-label="Sesli açıklama"
          className="absolute right-3 bottom-3 w-8 h-8 bg-brand rounded-full flex items-center justify-center text-sm">
          🎤
        </button>
      </div>

      {/* Location */}
      <button type="button" onClick={getLocation}
        className="bg-dark-card border border-dark-border rounded-lg px-4 py-3 text-left flex items-center gap-2">
        <span className="text-lg">📍</span>
        <span className={`text-sm truncate ${location ? 'text-white' : 'text-[#444]'}`}>
          {location ? location.address : 'Konumumu Al'}
        </span>
      </button>

      {error && <p className="text-brand text-sm" role="alert">{error}</p>}

      <button type="submit" disabled={loading || !title || !categoryId || !photo || !location}
        className="bg-brand text-white py-4 rounded-xl font-black text-base disabled:opacity-50 mt-2">
        {loading ? 'Gönderiliyor...' : 'Gönder'}
      </button>
    </form>
  );
}
