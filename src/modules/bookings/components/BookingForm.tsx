'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { todayIso } from '@/shared/lib/format';
import { showToast } from '@/shared/lib/toast';
import { createBooking, fetchFullSlots } from '../services/bookings.service';

const field = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none';
const label = 'block text-xs font-bold text-ink mb-1';

/** Sunday is by appointment only: customers ask for the day and the shop calls back with a time. */
const isSunday = (iso: string) => !!iso && new Date(`${iso}T00:00:00`).getDay() === 0;

/** Times already past today (with an hour's notice), so nobody books 9:00 at 11:00. */
function isPast(date: string, time: string): boolean {
  if (date !== todayIso()) return false;
  const [h, m] = time.split(':').map(Number);
  const now = new Date();
  return h * 60 + m < now.getHours() * 60 + now.getMinutes() + 60;
}

/** Public "Book a Fitting" form. `initialService` comes from ?service= (e.g. a gallery "Book" button). */
export function BookingForm({ initialService = '', slots = [] }: { initialService?: string; slots?: string[] }) {
  const empty = { name: '', phone: '', email: '', date: '', time: '', service: initialService, notes: '' };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const [full, setFull] = useState<string[]>([]);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Check which times are taken whenever the date changes.
  useEffect(() => {
    if (!form.date || isSunday(form.date)) return;
    let live = true;
    void fetchFullSlots(form.date).then((taken) => {
      if (!live) return;
      setFull(taken);
      setForm((f) => (taken.includes(f.time) ? { ...f, time: '' } : f));
    });
    return () => {
      live = false;
    };
  }, [form.date]);

  const offerTimes = slots.length > 0 && !!form.date && !isSunday(form.date);
  const open = offerTimes ? slots.filter((t) => !full.includes(t) && !isPast(form.date, t)) : [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (sending) return;
    if (offerTimes && !form.time) {
      setError(open.length ? 'Please choose a time.' : 'That day is fully booked. Please choose another date.');
      return;
    }
    setSending(true);
    const result = await createBooking(form);
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError('');
    const when = form.time ? `${form.date} at ${form.time}` : form.date;
    setForm({ ...empty, service: '' });
    setFull([]);
    // An empty id means it was kept on this device (offline); the outbox shows its own message.
    if (result.data) showToast(`Appointment ${result.data} requested for ${when}. We will confirm on WhatsApp.`);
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
              <input value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, time: '' }))} type="date" min={todayIso()} required className={field} />
            </label>
          </div>
          {offerTimes && (
            <fieldset>
              <legend className={label}>Preferred Time *</legend>
              {open.length === 0 ? (
                <p className="text-xs text-coral font-semibold">That day is fully booked. Please choose another date.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {slots.map((t) => {
                    const taken = !open.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={taken}
                        onClick={() => setForm((f) => ({ ...f, time: t }))}
                        aria-pressed={form.time === t}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition ${
                          form.time === t
                            ? 'bg-jungle border-jungle text-white'
                            : taken
                              ? 'bg-mist border-mist text-slate-400 line-through cursor-not-allowed'
                              : 'bg-white border-slate-300 text-ink hover:border-jungle'
                        }`}
                      >
                        {t}
                        {taken && <span className="sr-only"> (taken)</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>
          )}
          {isSunday(form.date) && <p className="text-xs text-slateink">Sundays are by appointment only: send your request and we will call you to agree a time.</p>}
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
