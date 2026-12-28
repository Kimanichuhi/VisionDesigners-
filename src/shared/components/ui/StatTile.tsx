import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

const TONES = {
  jungle: { icon: 'bg-jungle-soft text-jungle', bar: 'bg-jungle' },
  orange: { icon: 'bg-orangebrand-soft text-orangebrand', bar: 'bg-orangebrand' },
  ink: { icon: 'bg-mist text-ink', bar: 'bg-ink' },
} as const;

interface StatTileProps {
  label: string;
  value: ReactNode;
  /** One short line under the number, e.g. "3 ready for pickup". */
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: keyof typeof TONES;
  loading?: boolean;
  /** Data failed to load: shows a dash instead of a misleading zero. */
  failed?: boolean;
}

/** KPI card for the dashboard overview. The number stays in text ink; colour only marks the icon. */
export function StatTile({ label, value, hint, icon: Icon, tone = 'jungle', loading = false, failed = false }: StatTileProps) {
  const t = TONES[tone];
  return (
    <div className="relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-5 soft-card-shadow">
      <span className={`absolute inset-x-0 top-0 h-0.5 ${t.bar} opacity-70`} aria-hidden />
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs font-medium text-slateink">{label}</div>
        {Icon && (
          <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${t.icon}`} aria-hidden>
            <Icon className="w-4.5 h-4.5" />
          </span>
        )}
      </div>
      {loading ? (
        <div className="mt-2 h-8 w-24 rounded-lg bg-mist animate-pulse" role="status" aria-label={`Loading ${label}`} />
      ) : (
        <div className="mt-1 text-2xl sm:text-[1.7rem] font-bold text-ink tabular-nums tracking-tight">{failed ? '—' : value}</div>
      )}
      {!loading && (failed || hint) && <div className="mt-1 text-[11px] text-slateink">{failed ? 'Could not load' : hint}</div>}
    </div>
  );
}
