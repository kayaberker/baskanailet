import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
        <h1 className="text-4xl font-bold text-red-500">403</h1>
        <p className="text-gray-500">Yetkisiz erişim. Bu sayfa sadece Admin rolüne açıktır.</p>
      </div>
    );
  }
  return <>{children}</>;
}
