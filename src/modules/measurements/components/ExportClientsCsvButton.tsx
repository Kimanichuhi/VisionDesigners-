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
    <button type="button" onClick={onClick} className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-jungle/40 hover:text-jungle text-xs font-semibold text-slateink transition">
      <Download className="w-3.5 h-3.5" /> export csv
    </button>
  );
}
