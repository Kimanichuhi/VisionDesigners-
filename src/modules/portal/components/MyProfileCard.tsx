'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { loadMyProfile, updateMyProfile, type MyProfile } from '@/modules/auth';
import { showToast } from '@/shared/lib/toast';

const field = 'w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none';

/** The customer's own details; the phone is what lets the shop link their orders. */
export function MyProfileCard({ onPhone }: { onPhone?: (phone: string) => void }) {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadMyProfile().then((r) => {
      if (!r.ok) return;
      setProfile(r.data);
      onPhone?.(r.data.phone);
      if (!r.data.phone) {
        setForm({ name: r.data.name, phone: '' });
        setEditing(true);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await updateMyProfile(form.name, form.phone);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setError('');
    setEditing(false);
    setProfile((p) => (p ? { ...p, name: form.name.trim(), phone: form.phone.trim() } : p));
    onPhone?.(form.phone.trim());
    showToast('Your details are saved.');
  };

  if (!profile) return <div className="h-24 rounded-2xl bg-mist animate-pulse" aria-hidden />;

  if (editing) {
    return (
      <form onSubmit={save} className="space-y-3">
        {!profile.phone && <p className="text-xs text-orangebrand font-semibold">Add your phone number so we can link your suit orders to this account.</p>}
        {error && <div className="px-3 py-2 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-bold text-ink mb-1">Full name</span>
            <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required autoComplete="name" className={field} />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-ink mb-1">Phone / WhatsApp</span>
            <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} type="tel" required autoComplete="tel" placeholder="0712 345 678" className={field} />
          </label>
        </div>
        <div className="flex gap-2 justify-end">
          {profile.phone && (
            <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slateink">Cancel</button>
          )}
          <button type="submit" disabled={busy} className="px-5 py-2 rounded-full bg-jungle text-white text-xs font-bold uppercase disabled:opacity-60">{busy ? 'Saving…' : 'Save details'}</button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-1 text-xs">
        <div><dt className="text-slateink">Name</dt><dd className="font-semibold text-ink">{profile.name || '—'}</dd></div>
        <div><dt className="text-slateink">Email</dt><dd className="font-semibold text-ink">{profile.email}</dd></div>
        <div><dt className="text-slateink">Phone</dt><dd className="font-semibold text-ink">{profile.phone || '—'}</dd></div>
      </dl>
      <button type="button" onClick={() => { setForm({ name: profile.name, phone: profile.phone }); setEditing(true); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-300 text-[11px] font-bold text-ink">
        <Pencil className="w-3 h-3" aria-hidden /> Edit
      </button>
    </div>
  );
}
