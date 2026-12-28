'use client';

import type { ReactNode } from 'react';
import { isEnabled } from '@/shared/config/features';
import { requestInstall } from '@/shared/lib/pwa';

export function InstallAppButton({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  if (!isEnabled('pwa')) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        onClick?.();
        void requestInstall();
      }}
    >
      {children}
    </button>
  );
}
