'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { submitEnquiry } from '../services/enquiries.service';
import { ENQUIRY_TOPICS, type EnquiryInput } from '../types';

const field = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none bg-white';
const label = 'block text-xs font-bold text-ink mb-1';
const EMPTY: EnquiryInput = { name: '', phone: '', email: '', topic: 'General', message: '' };

/** Public "Send us a message" form on the Contact page. Lands in the dashboard Enquiries inbox. */
export function EnquiryForm() {
  const [form, setForm] = useState<EnquiryInput>(EMPTY);
  const [error, setError] = useState('');
  const [sentId, setSentId] = useState('');
  const [sending, setSending] = useState(false);
  const set = (key: keyof EnquiryInput) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    const result = await submitEnquiry(form);
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    setForm(EMPTY);
    setSentId(result.data || 'offline');
  };

  if (sentId) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-8 soft-card-shadow text-center" role="status">
        <CheckCircle2 className="w-10 h-10 text-jungle mx-auto mb-3" />
        <h3 className="font-bold text-jungle text-lg">{sentId === 'offline' ? 'Message saved' : 'Message received'}</h3>
        <p className="text-xs text-slateink mt-1">
          {sentId === 'offline'
            ? 'You are offline, so it is saved on this device and will be sent automatically when you are back online.'
            : `Reference ${sentId}. We usually reply within a few hours during opening times.`}
        </p>
        <button type="button" onClick={() => setSentId('')} className="mt-5 px-5 py-2 rounded-full bg-mist text-ink text-xs font-bold">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 soft-card-shadow space-y-4">
      <div>
        <h3 className="font-bold text-jungle text-lg">Send us a message</h3>
        <p className="text-xs text-slateink">Questions about pricing, wedding parties or an existing order. We reply by phone, WhatsApp or email.</p>
      </div>
      {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold" role="alert">{error}</div>}
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block">
          <span className={label}>Your name *</span>
          <input value={form.name} onChange={set('name')} required placeholder="e.g. Samuel Njoroge" className={field} />
        </label>
        <label className="block">
          <span className={label}>Topic</span>
          <select value={form.topic} onChange={set('topic')} className={field}>
            {ENQUIRY_TOPICS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="block">
          <span className={label}>Phone / WhatsApp</span>
          <input value={form.phone} onChange={set('phone')} type="tel" placeholder="0712 345 678" className={field} />
        </label>
        <label className="block">
          <span className={label}>Email</span>
          <input value={form.email} onChange={set('email')} type="email" placeholder="you@example.com" className={field} />
        </label>
      </div>
      <p className="text-[11px] text-slateink -mt-2">Give at least one: phone or email.</p>
      <label className="block">
        <span className={label}>Message *</span>
        <textarea value={form.message} onChange={set('message')} required rows={4} placeholder="How can we help?" className={field} />
      </label>
      <button type="submit" disabled={sending} className="w-full py-3 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider transition disabled:opacity-60">
        {sending ? 'Sending…' : 'Send message'}
      </button>
    </form>
  );
}
