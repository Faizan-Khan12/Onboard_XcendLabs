const styles = {
  draft: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  sent: 'bg-blue-50 text-blue-700 border-blue-200',
  viewed: 'bg-violet-50 text-violet-700 border-violet-200',
  signed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  expired: 'bg-rose-50 text-rose-700 border-rose-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  initiated: 'bg-amber-50 text-amber-700 border-amber-200',
};

export function StatusBadge({ status }) {
  const s = status?.toLowerCase() || 'draft';
  return (
    <span
      data-testid={`status-badge-${s}`}
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${styles[s] || styles.draft}`}
    >
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}
