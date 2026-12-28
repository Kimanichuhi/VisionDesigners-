'use client';

import { Download } from 'lucide-react';
import { showToast } from '@/shared/lib/toast';
import { clientsRemote, exportClientsCsv } from '../services/measurements.service';

export function ExportClientsCsvButton() {
  const onClick = () => {
    const result = exportClientsCsv(clientsRemote.store.get().data);
    if (!result.ok) showToast(result.error);
  };
  return (
    <button type="button" onClick={onClick} className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold uppercase">
      <Download className="w-3.5 h-3.5" /> Export CSV
    </button>
  );
}
