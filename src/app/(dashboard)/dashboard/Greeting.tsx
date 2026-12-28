'use client';

import { useEffect, useState } from 'react';

/** "Good morning" in the shop's local time. Rendered after mount so server and browser agree. */
export function Greeting() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  const hour = now?.getHours() ?? 9;
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const date = now?.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <p className="text-xs text-slateink lowercase min-h-4">{date ?? '\u00a0'}</p>
        <h2 className="text-2xl font-bold text-ink">Good {part}</h2>
      </div>
      <p className="text-xs text-slateink">Here is what needs your hands today.</p>
    </div>
  );
}
