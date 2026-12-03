import { formatStatusLabel, normalizeStatusKey } from '../utils/formatters';

const STATUS_STYLES = {
  open: 'bg-amber-50 text-amber-700 ring-amber-200',
  under_review: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  assigned: 'bg-sky-50 text-sky-700 ring-sky-200',
  in_progress: 'bg-blue-50 text-blue-700 ring-blue-200',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  reopened: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export default function StatusBadge({ status }) {
  const key = normalizeStatusKey(status);
  const style = STATUS_STYLES[key] ?? 'bg-slate-100 text-slate-600 ring-slate-200';

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${style}`}
    >
      {formatStatusLabel(status)}
    </span>
  );
}