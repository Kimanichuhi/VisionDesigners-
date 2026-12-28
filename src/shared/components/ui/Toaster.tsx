'use client';

import { toastStore } from '../../lib/toast';
import { useStore } from '../../lib/use-store';

/** Renders messages from showToast(). Mounted once in the root layout. */
export function Toaster() {
  const toast = useStore(toastStore);
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 rounded-full bg-jungle text-white text-xs font-bold shadow-xl transition-opacity duration-300 pointer-events-none ${toast.visible ? 'opacity-100' : 'opacity-0'}`}
    >
      {toast.message}
    </div>
  );
}
