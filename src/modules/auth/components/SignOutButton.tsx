'use client';

import { useRouter } from 'next/navigation';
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
        await signOut();
        router.replace('/');
        router.refresh();
        showToast('Signed out.');
      }}
    >
      {variant === 'dashboard' ? 'sign out' : 'Sign Out'}
    </button>
  );
}
