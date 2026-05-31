import { NavLink } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

const navItems = [
  { to: '/moderation', label: 'Moderasyon Kuyruğu', icon: '🛠️', adminOnly: false },
  { to: '/dashboard', label: 'Dashboard', icon: '📊', adminOnly: true },
  { to: '/users', label: 'Kullanıcılar', icon: '👥', adminOnly: true },
  { to: '/filter-logs', label: 'Filtre Kayıtları', icon: '🚫', adminOnly: true },
  { to: '/city-settings', label: 'Şehir Ayarları', icon: '🏙️', adminOnly: true },
];

export function Sidebar() {
  const { user, signOut } = useAuth();

  return (
    <aside className="w-56 bg-gray-900 text-white flex flex-col h-screen fixed left-0 top-0">
      <div className="px-4 py-5 border-b border-gray-700">
        <p className="font-bold text-sm">Baskana İlet</p>
        <p className="text-xs text-gray-400">Admin Paneli</p>
      </div>
      <nav className="flex-1 px-2 py-4 flex flex-col gap-1">
        {navItems
          .filter((item) => !item.adminOnly || user?.role === 'admin')
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive ? 'bg-brand text-white' : 'text-gray-300 hover:bg-gray-800'
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>
      <div className="px-4 py-4 border-t border-gray-700">
        <button
          onClick={signOut}
          className="w-full text-left text-xs text-gray-400 hover:text-white transition-colors"
        >
          Çıkış Yap ↗
        </button>
      </div>
    </aside>
  );
}
