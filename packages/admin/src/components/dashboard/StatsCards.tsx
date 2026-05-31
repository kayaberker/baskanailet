import type { StatsOverview } from '@/lib/api';

export function StatsCards({ stats }: { stats: StatsOverview }) {
  const cards = [
    { label: 'Toplam', value: stats.total, color: 'text-gray-900' },
    { label: 'Bekleyen', value: stats.pending, color: 'text-yellow-600' },
    { label: 'Onaylanan', value: stats.approved, color: 'text-green-600' },
    { label: 'Reddedilen', value: stats.rejected, color: 'text-red-600' },
  ];
  return (
    <div className="grid grid-cols-4 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">{card.label}</p>
          <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
