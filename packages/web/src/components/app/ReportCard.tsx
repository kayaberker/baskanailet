import type { Report } from '@/lib/types';

function daysOpen(createdAt: string) {
  return Math.floor((Date.now() - new Date(createdAt).getTime()) / 86_400_000);
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  approved: { label: 'AÇIK', color: 'text-brand' },
  resolved: { label: 'ÇÖZÜLDÜ', color: 'text-green-400' },
  pending: { label: 'BEKLİYOR', color: 'text-yellow-400' },
  rejected: { label: 'REDDEDİLDİ', color: 'text-[#555]' },
};

export default function ReportCard({ report }: { report: Report }) {
  const days = daysOpen(report.created_at);
  const status = STATUS_LABELS[report.status] ?? STATUS_LABELS.pending;
  return (
    <div className="bg-dark-card border border-dark-border rounded-xl px-4 py-3 flex items-center gap-3">
      <div className="text-2xl flex-shrink-0">{report.categories?.icon ?? '📌'}</div>
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-semibold truncate">{report.title}</p>
        <p className="text-[#555] text-xs mt-0.5">
          {days > 0 ? `${days} gündür` : 'Bugün'} · {report.incidents?.report_count ?? 1} kişi
        </p>
      </div>
      <span className={`text-[10px] font-bold flex-shrink-0 ${status.color}`}>{status.label}</span>
    </div>
  );
}
