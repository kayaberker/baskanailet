import { useNavigate } from 'react-router-dom';

export default function UnauthorizedPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 text-center p-8">
      <h1 className="text-5xl font-bold text-red-500">403</h1>
      <p className="text-gray-600">Bu sayfaya erişim yetkiniz bulunmuyor.</p>
      <button
        onClick={() => navigate('/login')}
        className="mt-4 bg-brand text-white px-6 py-2 rounded-lg text-sm font-medium"
      >
        Giriş Sayfasına Dön
      </button>
    </div>
  );
}
