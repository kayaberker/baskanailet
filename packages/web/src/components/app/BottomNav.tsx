import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Map, Trophy, User } from 'lucide-react';

export default function BottomNav() {
  const navigate = useNavigate();
  const base = 'flex flex-col items-center gap-0.5 text-[10px] transition-colors';
  const active = 'text-brand';
  const inactive = 'text-[#444]';

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-[#0f0f1a] border-t border-dark-border flex justify-around items-center px-2 pb-safe pt-2 z-50 h-16">
      <NavLink to="/app" end className={({ isActive }) => `${base} ${isActive ? active : inactive}`}>
        <Home size={22} /><span>Ana Sayfa</span>
      </NavLink>
      <NavLink to="/app/map" className={({ isActive }) => `${base} ${isActive ? active : inactive}`}>
        <Map size={22} /><span>Harita</span>
      </NavLink>

      {/* Center big button — overshoots upward */}
      <button onClick={() => navigate('/app/report')}
        className="w-14 h-14 bg-brand rounded-full flex items-center justify-center shadow-[0_4px_20px_rgba(231,76,60,0.5)] -mt-6 flex-shrink-0 text-white text-2xl font-black">
        +
      </button>

      <NavLink to="/app/leaderboard" className={({ isActive }) => `${base} ${isActive ? active : inactive}`}>
        <Trophy size={22} /><span>Sıralama</span>
      </NavLink>
      <NavLink to="/app/profile" className={({ isActive }) => `${base} ${isActive ? active : inactive}`}>
        <User size={22} /><span>Profil</span>
      </NavLink>
    </nav>
  );
}
