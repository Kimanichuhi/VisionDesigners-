'use client';

import { useRouter } from 'next/navigation';
import { myOps } from '@/shared/lib/outbox';
import { showToast } from '@/shared/lib/toast';
import { signOut } from '../services/auth.service';

const STYLES = {
  dashboard: 'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-jungle hover:bg-jungle-dark text-white text-xs font-semibold transition',
  account: 'px-4 py-2 rounded-full border border-jungle text-jungle text-xs font-bold uppercase',
} as const;

export function SignOutButton({ variant = 'dashboard' }: { variant?: keyof typeof STYLES }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={STYLES[variant]}
      onClick={async () => {
        const waiting = myOps().length;
        if (waiting && !window.confirm(`${waiting} ${waiting === 1 ? 'change has' : 'changes have'} not been saved online yet. If you sign out now ${waiting === 1 ? 'it' : 'they'} will be lost. Sign out anyway?`)) return;
        await signOut();
        router.replace('/');
        router.refresh();
        showToast('Signed out.');
      }}
    >
      Sign out
    </button>
  );
}
