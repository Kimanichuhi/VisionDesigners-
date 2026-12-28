'use client';

import { useRouter } from 'next/navigation';
import { showToast } from '@/shared/lib/toast';
import { signOut } from '../services/auth.service';

const STYLES = {
  dashboard: 'px-4 py-2 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase',
  account: 'px-4 py-2 rounded-full border border-jungle text-jungle text-xs font-bold uppercase',
} as const;

export function SignOutButton({ variant = 'dashboard' }: { variant?: keyof typeof STYLES }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={STYLES[variant]}
      onClick={async () => {
        await signOut();
        router.replace('/');
        router.refresh();
        showToast('Signed out.');
      }}
    >
      Sign Out
    </button>
  );
}
