'use client';

import { useState, type FormEvent } from 'react';
import { showToast } from '@/shared/lib/toast';
import { createBooking } from '../services/bookings.service';

const field = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none';
const label = 'block text-xs font-bold text-ink mb-1';

/** Public "Book a Fitting" form. `initialService` comes from ?service= (e.g. a gallery "Book" button). */
export function BookingForm({ initialService = '' }: { initialService?: string }) {
  const empty = { name: '', phone: '', email: '', date: '', service: initialService, notes: '' };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    const result = await createBooking(form);
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    setForm({ ...empty, service: '' });
    showToast(`Appointment ${result.data} confirmed! See you in Ol Kalou.`);
  };

  return (
    <section className="py-12 max-w-3xl mx-auto px-4 sm:px-6">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 soft-card-shadow">
        <div className="text-center mb-8">
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-orangebrand mb-2">Schedule Your Visit</div>
          <h2 className="text-3xl font-bold text-jungle">Book a Fitting Appointment</h2>
          <p className="text-xs text-slateink mt-1">Appointments sync directly to our Ol Kalou Operations Dashboard.</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className={label}>Full Name *</span>
              <input value={form.name} onChange={set('name')} type="text" required placeholder="e.g. Samuel Njoroge" className={field} />
            </label>
            <label className="block">
              <span className={label}>Phone / WhatsApp *</span>
              <input value={form.phone} onChange={set('phone')} type="tel" required placeholder="0712 345 678" className={field} />
            </label>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className={label}>Email (optional)</span>
              <input value={form.email} onChange={set('email')} type="email" placeholder="you@example.com" className={field} />
            </label>
            <label className="block">
              <span className={label}>Preferred Date *</span>
              <input value={form.date} onChange={set('date')} type="date" required className={field} />
            </label>
          </div>
          <label className="block">
            <span className={label}>Service / Design</span>
            <input value={form.service} onChange={set('service')} type="text" placeholder="e.g. 3-Piece Ceremonial Suit or VD-G01" className={field} />
          </label>
          <label className="block">
            <span className={label}>Notes (Fabric, Color, Event Date)</span>
            <textarea value={form.notes} onChange={set('notes')} rows={3} placeholder="Tell us about your event or preferred fabric..." className={field} />
          </label>
          <button type="submit" disabled={sending} className="w-full py-3.5 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider shadow-lg transition disabled:opacity-60">
            {sending ? 'Sending…' : 'Confirm Appointment Request'}
          </button>
        </form>
      </div>
    </section>
  );
}
