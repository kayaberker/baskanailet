import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import PhoneScreen from '@/components/auth/PhoneScreen';
import OtpScreen from '@/components/auth/OtpScreen';
import CityScreen from '@/components/auth/CityScreen';

type Step = 'phone' | 'otp' | 'city';

export default function LoginPage() {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [token, setToken] = useState('');
  const { setToken: saveToken } = useAuth();
  const navigate = useNavigate();

  function onSent(p: string) { setPhone(p); setStep('otp'); }

  function onVerified(t: string, isNewUser: boolean) {
    setToken(t);
    if (isNewUser) { setStep('city'); }
    else { saveToken(t, null); navigate('/app'); }
  }

  function onCitySelected(cityId: string) { saveToken(token, cityId); navigate('/app'); }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-[#1a1a2e]">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <span className="text-white font-black text-xl">⚠️ BASKANA İLET</span>
        </div>
        <div className="bg-dark-card border border-dark-border rounded-2xl p-6">
          {step === 'phone' && <PhoneScreen onSent={onSent} />}
          {step === 'otp' && <OtpScreen phone={phone} onVerified={onVerified} onBack={() => setStep('phone')} />}
          {step === 'city' && <CityScreen token={token} onSelected={onCitySelected} />}
        </div>
      </div>
    </div>
  );
}
