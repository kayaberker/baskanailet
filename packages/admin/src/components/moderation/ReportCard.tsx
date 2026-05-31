import { useState } from 'react';
import type { Report } from '@/lib/api';

interface Props {
  report: Report;
  onApprove: (id: string) => void;
  onReject: (id: string, reason: string) => void;
  onResolve: (id: string) => void;
  onEdit: (id: string, description: string) => void;
  onSelectUser: (userId: string) => void;
  disabled: boolean;
}

const REJECT_REASONS = [
  { value: 'irrelevant', label: 'Alakasız' },
  { value: 'spam', label: 'Spam' },
  { value: 'offensive', label: 'Uygunsuz içerik' },
  { value: 'other', label: 'Diğer' },
];

export function ReportCard({ report, onApprove, onReject, onResolve, onEdit, onSelectUser, disabled }: Props) {
  const [showRejectMenu, setShowRejectMenu] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editText, setEditText] = useState(report.description ?? '');

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4">
      {report.photo_url && (
        <img
          src={report.photo_url}
          alt="bildirim"
          className="w-24 h-24 object-cover rounded-lg flex-shrink-0"
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span
              className="text-xs font-medium px-2 py-0.5 rounded-full"
              style={{ background: report.categories.color + '20', color: report.categories.color }}
            >
              {report.categories.icon} {report.categories.name}
            </span>
            <h3 className="font-semibold text-gray-900 mt-1 text-sm">{report.title}</h3>
            {report.description && (
              <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{report.description}</p>
            )}
            <p className="text-xs text-gray-400 mt-1">
              📍 {report.address_text ?? `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)}`}
              {report.districts && ` · ${report.districts.name}`}
            </p>
          </div>
          <span className="text-xs text-gray-400 flex-shrink-0">
            {new Date(report.created_at).toLocaleDateString('tr-TR')}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <button
            onClick={() => onApprove(report.id)}
            disabled={disabled}
            className="px-3 py-1 bg-success text-white text-xs rounded-lg font-medium disabled:opacity-50"
          >
            ✓ Onayla
          </button>
          <div className="relative">
            <button
              onClick={() => setShowRejectMenu(!showRejectMenu)}
              disabled={disabled}
              className="px-3 py-1 bg-danger text-white text-xs rounded-lg font-medium disabled:opacity-50"
            >
              ✕ Reddet ▾
            </button>
            {showRejectMenu && (
              <div className="absolute top-8 left-0 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-36">
                {REJECT_REASONS.map((r) => (
                  <button
                    key={r.value}
                    onClick={() => { onReject(report.id, r.value); setShowRejectMenu(false); }}
                    className="block w-full text-left px-3 py-2 text-xs hover:bg-gray-50"
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => onResolve(report.id)}
            disabled={disabled}
            className="px-3 py-1 bg-gray-200 text-gray-700 text-xs rounded-lg font-medium disabled:opacity-50"
          >
            ⭕ Çözüldü
          </button>
          {report.has_soft_warn && (
            <button
              onClick={() => setShowEditDialog(true)}
              disabled={disabled}
              className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-lg font-medium disabled:opacity-50"
            >
              ✏️ Düzenle
            </button>
          )}
          <button
            onClick={() => onSelectUser(report.users.id)}
            className="ml-auto text-xs text-gray-400 hover:text-gray-600"
          >
            👤 {report.users.display_name ?? report.users.phone.slice(0, 7) + '***'}
          </button>
        </div>
      </div>
      {showEditDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="font-semibold text-gray-900 mb-3">Açıklamayı Düzenle</h3>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowEditDialog(false)} className="px-4 py-2 text-sm text-gray-500">İptal</button>
              <button
                onClick={() => { onEdit(report.id, editText); setShowEditDialog(false); }}
                className="px-4 py-2 bg-brand text-white text-sm rounded-lg font-medium"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
