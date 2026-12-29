'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { VdLogo } from '@/shared/components/VdLogo';
import { showToast } from '@/shared/lib/toast';
import { homeFor, requestPasswordReset, signIn, signUp } from '../services/auth.service';
import type { AuthTab, Session } from '../types';

const field = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none';
const label = 'block text-xs font-bold text-ink mb-1';
const TABS: { id: AuthTab; label: string }[] = [
  { id: 'signin', label: 'Sign In' },
  { id: 'signup', label: 'Create Account' },
  { id: 'forgot', label: 'Forgot' },
];

/** Centered sign-in card: client / staff toggle and Sign In, Create Account, Forgot tabs. */
interface LoginFormProps {
  initialTab?: AuthTab;
  /** Same-site path to return to after signing in (already validated by the page). */
  next?: string;
  /** Message to show on arrival, e.g. after an expired email link. */
  notice?: string;
}

export function LoginForm({ initialTab = 'signin', next, notice }: LoginFormProps) {
  const router = useRouter();
  const [role, setRole] = useState<'client' | 'staff'>('client');
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [error, setError] = useState(notice ?? '');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signin, setSignin] = useState({ email: '', password: '' });
  const [signup, setSignup] = useState({ name: '', email: '', phone: '', password: '' });
  const [forgotEmail, setForgotEmail] = useState('');

  const switchTab = (t: AuthTab) => {
    setTab(t);
    setError('');
    setSuccess('');
  };

  const enter = (session: Session) => {
    if (session.role === 'admin') showToast('Welcome to Operations Dashboard.');
    // A client may not be sent into the dashboard, whatever ?next= says.
    const target = next && (session.role === 'admin' || !next.startsWith('/dashboard')) ? next : homeFor(session);
    router.replace(target);
    router.refresh();
  };

  /** Run one auth action with a busy flag, clearing old messages first. */
  const run = (action: () => Promise<void>) => async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const onSignIn = run(async () => {
    const r = await signIn(signin.email, signin.password);
    if (r.ok) enter(r.data);
    else setError(r.error);
  });

  const onSignUp = run(async () => {
    const r = await signUp(signup.name, signup.email, signup.phone, signup.password);
    if (!r.ok) setError(r.error);
    else if (r.data) enter(r.data);
    else setSuccess('Account created! Check your email and click the confirmation link, then sign in.');
  });

  const onForgot = run(async () => {
    const r = await requestPasswordReset(forgotEmail);
    if (r.ok) setSuccess(r.data);
    else setError(r.error);
  });

  return (
    <div className="min-h-screen bg-alabaster flex items-center justify-center p-4 w-full">
      <div className="w-full max-w-[460px] bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-2xl">
        <div className="h-2 w-full flex">
          <div className="w-2/3 bg-jungle" />
          <div className="w-1/3 bg-orangebrand" />
        </div>
        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <VdLogo className="w-14 h-14 mb-2" />
            <h1 className="text-2xl font-bold text-jungle uppercase tracking-wider">Vision Designers</h1>
            <p className="text-xs text-slateink">Client Account &amp; Staff Operations Portal</p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-full bg-mist mb-4">
            <button type="button" onClick={() => setRole('client')} aria-pressed={role === 'client'} className={`py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${role === 'client' ? 'bg-jungle text-white' : 'text-slateink'}`}>
              Client Account
            </button>
            <button type="button" onClick={() => setRole('staff')} aria-pressed={role === 'staff'} className={`py-2 rounded-full text-xs font-bold uppercase tracking-wider transition ${role === 'staff' ? 'bg-orangebrand text-white' : 'text-slateink'}`}>
              Staff Portal
            </button>
          </div>

          <div className="flex justify-center gap-4 border-b border-slate-200 mb-5 text-xs font-bold uppercase tracking-wider" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => switchTab(t.id)}
                className={`pb-2.5 border-b-2 ${tab === t.id ? 'border-orangebrand text-jungle' : 'border-transparent text-slateink'}`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && <div className="mb-4 px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
          {success && <div className="mb-4 px-4 py-2.5 rounded-xl bg-jungle-soft text-jungle text-xs font-bold">{success}</div>}

          {tab === 'signin' && (
            <form onSubmit={onSignIn} className="space-y-4">
              <label className="block">
                <span className={label}>Email Address</span>
                <input value={signin.email} onChange={(e) => setSignin((s) => ({ ...s, email: e.target.value }))} type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
              </label>
              <label className="block">
                <span className={label}>Password</span>
                <span className="relative block">
                  <input
                    value={signin.password}
                    onChange={(e) => setSignin((s) => ({ ...s, password: e.target.value }))}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter password"
                    className={`${field} pr-11`}
                  />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slateink hover:text-jungle" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </span>
              </label>
              <button type="submit" disabled={busy} className="w-full py-3 rounded-full bg-jungle hover:bg-jungle-dark text-white text-xs font-bold uppercase tracking-wider shadow transition disabled:opacity-60">
                {busy ? 'Signing In…' : 'Sign In'}
              </button>
              {role === 'staff' && <p className="text-[11px] text-center text-slateink">Staff accounts are set up by the shop owner in Supabase.</p>}
            </form>
          )}

          {tab === 'signup' && (
            <form onSubmit={onSignUp} className="space-y-4">
              <label className="block">
                <span className={label}>Full Name</span>
                <input value={signup.name} onChange={(e) => setSignup((s) => ({ ...s, name: e.target.value }))} type="text" required autoComplete="name" placeholder="e.g. Peter Mwangi" className={field} />
              </label>
              <label className="block">
                <span className={label}>Email Address</span>
                <input value={signup.email} onChange={(e) => setSignup((s) => ({ ...s, email: e.target.value }))} type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
              </label>
              <label className="block">
                <span className={label}>Phone / WhatsApp</span>
                <input value={signup.phone} onChange={(e) => setSignup((s) => ({ ...s, phone: e.target.value }))} type="tel" required autoComplete="tel" placeholder="0712 345 678" className={field} />
                <span className="block text-[10px] text-slateink mt-1">The number you give the shop, so we can link your suit orders to this account.</span>
              </label>
              <label className="block">
                <span className={label}>Password</span>
                <input value={signup.password} onChange={(e) => setSignup((s) => ({ ...s, password: e.target.value }))} type="password" required minLength={6} autoComplete="new-password" placeholder="Min. 6 characters" className={field} />
              </label>
              <button type="submit" disabled={busy} className="w-full py-3 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-60">
                {busy ? 'Creating…' : 'Create Client Account'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <form onSubmit={onForgot} className="space-y-4">
              <label className="block">
                <span className={label}>Registered Email</span>
                <input value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
              </label>
              <button type="submit" disabled={busy} className="w-full py-3 rounded-full bg-jungle text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-60">
                {busy ? 'Sending…' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-200 text-center">
            <Link href="/" className="text-xs font-bold text-jungle hover:text-orangebrand inline-flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
