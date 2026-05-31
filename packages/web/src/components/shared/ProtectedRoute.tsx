import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="text-[#444]">Yükleniyor...</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
