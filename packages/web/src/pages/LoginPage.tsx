import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import PhoneScreen from '@/components/auth/PhoneScreen';
import OtpScreen from '@/components/auth/OtpScreen';
import CityScreen from '@/components/auth/CityScreen';
import GoogleButton from '@/components/auth/GoogleButton';
import GoogleOtpScreen from '@/components/auth/GoogleOtpScreen';

type Step = 'phone' | 'otp' | 'city' | 'google-phone' | 'google-otp';

export default function LoginPage() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [token, setToken] = useState('');
  const [googleSession, setGoogleSession] = useState<Session | null>(null);
  const [googlePhone, setGooglePhone] = useState('');
  const [googleError, setGoogleError] = useState('');
  const { setToken: saveToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return;
      if (session.user.app_metadata?.provider !== 'google') return;
      handleGoogleSession(session);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleGoogleSession(session: Session) {
    const { data, error } = await supabase
      .from('users')
      .select('phone, city_id')
      .eq('id', session.user.id)
      .single();
    if (error && error.code !== 'PGRST116') {
      setGoogleError('Bir hata oluştu, lütfen tekrar deneyin');
      return;
    }
    if (data?.phone) {
      saveToken(session.access_token, data.city_id ?? null);
      navigate('/app');
    } else {
      setGoogleSession(session);
      setStep('google-phone');
    }
  }

  function onSent(p: string) { setPhone(p); setStep('otp'); }

  function onVerified(t: string, isNewUser: boolean) {
    setToken(t);
    if (isNewUser) setStep('city');
    else { saveToken(t, null); navigate('/app'); }
  }

  async function onCitySelected(cityId: string) {
    if (googleSession) {
      await supabase.auth.updateUser({ data: { city_id: cityId } });
    }
    saveToken(token, cityId);
    navigate('/app');
  }

  function onGooglePhoneSent(p: string) { setGooglePhone(p); setStep('google-otp'); }

  function onGoogleLinked(backendToken: string) {
    setToken(backendToken);
    setStep('city');
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-[#1a1a2e]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-white font-black text-xl">⚠️ BASKANA İLET</span>
        </div>
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6">
          {step === 'phone' && (
            <>
              <GoogleButton onError={setGoogleError} />
              {googleError && <p className="text-brand text-sm mt-2">{googleError}</p>}
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-dark-border" />
                <span className="text-[#555] text-sm">ya da</span>
                <div className="flex-1 h-px bg-dark-border" />
              </div>
              <PhoneScreen onSent={onSent} />
            </>
          )}
          {step === 'otp' && (
            <OtpScreen phone={phone} onVerified={onVerified} onBack={() => setStep('phone')} />
          )}
          {step === 'city' && <CityScreen token={token} onSelected={onCitySelected} />}
          {step === 'google-phone' && <PhoneScreen onSent={onGooglePhoneSent} />}
          {step === 'google-otp' && (
            googleSession
              ? <GoogleOtpScreen
                  phone={googlePhone}
                  googleToken={googleSession.access_token}
                  onLinked={onGoogleLinked}
                  onBack={() => setStep('google-phone')}
                />
              : <p className="text-red-400 text-sm">Oturum hatası, lütfen sayfayı yenileyin.</p>
          )}
        </div>
      </div>
    </div>
  );
}
