'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { VdLogo } from '@/shared/components/VdLogo';
import { showToast } from '@/shared/lib/toast';
import { updatePassword } from '../services/auth.service';

/** Reached from the password-reset email (via /auth/callback, which signs the user in). */
export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = await updatePassword(password);
    setSaving(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    showToast('Password updated.');
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-alabaster flex items-center justify-center p-4 w-full">
      <form onSubmit={submit} className="w-full max-w-[420px] bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
        <div className="flex flex-col items-center text-center">
          <VdLogo className="w-12 h-12 mb-2" />
          <h1 className="text-xl font-bold text-jungle">Choose a new password</h1>
        </div>
        {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
        <label className="block">
          <span className="block text-xs font-bold text-ink mb-1">New Password</span>
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required minLength={6} autoComplete="new-password" placeholder="Min. 6 characters" className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none" />
        </label>
        <button type="submit" disabled={saving} className="w-full py-3 rounded-full bg-jungle text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60">
          {saving ? 'Saving…' : 'Save Password'}
        </button>
      </form>
    </div>
  );
}
