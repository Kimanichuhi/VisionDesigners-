import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

interface PanelProps {
  title: string;
  /** Small line under the title. */
  subtitle?: string;
  /** "view all" link to the full tab. */
  href?: string;
  className?: string;
  /** Set when the data failed to load: replaces the body with a retry message. */
  failed?: boolean;
  onRetry?: () => void;
  children: ReactNode;
}

/** White card with a title row, used by the dashboard overview widgets. */
export function Panel({ title, subtitle, href, className = '', failed = false, onRetry, children }: PanelProps) {
  return (
    <section className={`bg-white border border-slate-200 rounded-2xl p-5 soft-card-shadow flex flex-col min-w-0 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm font-bold text-ink lowercase">{title}</h2>
          {subtitle && <p className="text-[11px] text-slateink mt-0.5">{subtitle}</p>}
        </div>
        {href && (
          <Link href={href} className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-jungle hover:text-orangebrand shrink-0">
            view all <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
      <div className="flex-1">
        {failed ? (
          <PanelEmpty>
            <span>
              Could not load this right now.{' '}
              {onRetry && (
                <button type="button" onClick={onRetry} className="font-semibold text-jungle underline underline-offset-2">
                  try again
                </button>
              )}
            </span>
          </PanelEmpty>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

/** Friendly empty state inside a panel. */
export function PanelEmpty({ children }: { children: ReactNode }) {
  return <div className="h-full min-h-24 flex items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slateink p-4 text-center">{children}</div>;
}
