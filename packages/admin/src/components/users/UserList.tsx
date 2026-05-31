import type { UserSummary } from '@/lib/api';

interface Props {
  users: UserSummary[];
  onSelect: (user: UserSummary) => void;
}

export function UserList({ users, onSelect }: Props) {
  return (
    <table className="w-full text-sm bg-white rounded-xl border border-gray-200 overflow-hidden">
      <thead className="bg-gray-50 border-b border-gray-200">
        <tr>
          <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Ad</th>
          <th className="text-left px-4 py-3 text-xs text-gray-500 font-medium">Telefon</th>
          <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Puan</th>
          <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Seviye</th>
          <th className="text-center px-4 py-3 text-xs text-gray-500 font-medium">Durum</th>
          <th className="text-right px-4 py-3 text-xs text-gray-500 font-medium">Kayıt</th>
        </tr>
      </thead>
      <tbody>
        {users.map((u) => (
          <tr
            key={u.id}
            onClick={() => onSelect(u)}
            className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
          >
            <td className="px-4 py-3 font-medium text-gray-900">{u.display_name ?? '—'}</td>
            <td className="px-4 py-3 text-gray-500 font-mono text-xs">
              {u.phone.slice(0, 4) + '***' + u.phone.slice(-2)}
            </td>
            <td className="px-4 py-3 text-right text-gray-700">{u.points}</td>
            <td className="px-4 py-3 text-right text-gray-700">L{u.level}</td>
            <td className="px-4 py-3 text-center">
              {u.is_banned ? (
                <span className="text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full">Banlı</span>
              ) : (
                <span className="text-xs px-2 py-0.5 bg-green-100 text-green-600 rounded-full">Aktif</span>
              )}
            </td>
            <td className="px-4 py-3 text-right text-xs text-gray-400">
              {new Date(u.created_at).toLocaleDateString('tr-TR')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
