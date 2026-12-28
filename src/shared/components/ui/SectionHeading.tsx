import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** Centered eyebrow + title + intro used at the top of every storefront page. */
export function SectionHeading({ eyebrow, title, children, className = 'mb-10' }: SectionHeadingProps) {
  return (
    <div className={`text-center max-w-2xl mx-auto ${className}`}>
      <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand mb-2">{eyebrow}</div>
      <h2 className="text-3xl sm:text-4xl font-bold text-jungle mb-3">{title}</h2>
      {children && <p className="text-sm text-slateink">{children}</p>}
    </div>
  );
}
