import type { ReactNode } from 'react';

const TONES = {
  jungle: 'text-jungle',
  orange: 'text-orangebrand',
  ink: 'text-ink',
} as const;

interface StatTileProps {
  label: string;
  value: ReactNode;
  tone?: keyof typeof TONES;
}

/** Large KPI tile for the dashboard overview. */
export function StatTile({ label, value, tone = 'jungle' }: StatTileProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="text-[11px] uppercase text-slateink">{label}</div>
      <div className={`text-2xl font-bold ${TONES[tone]}`}>{value}</div>
    </div>
  );
}

/** Small one-line summary tile ("Fabric Rolls: 3 tracked"). */
export function InfoTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="p-4 rounded-2xl bg-alabaster border border-slate-200 text-xs">
      <strong>{label}:</strong> {children}
    </div>
  );
}
