import { Link } from 'react-router-dom';

export default function Nav() {
  return (
    <nav className="bg-[#12122a]/95 px-6 py-4 flex justify-between items-center border-b border-white/5 sticky top-0 z-50">
      <span className="text-white font-black text-base tracking-wide">⚠️ BASKANA İLET</span>
      <Link to="/login" className="bg-brand text-white px-5 py-2 rounded-md text-sm font-bold hover:bg-red-700 transition-colors">
        Giriş Yap
      </Link>
    </nav>
  );
}
