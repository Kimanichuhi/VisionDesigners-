'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Smartphone } from 'lucide-react';
import { Modal } from '@/shared/components/ui/Modal';
import { fmtKES } from '@/shared/lib/format';
import type { Result } from '@/shared/types/result';

type Step = { s: 'form' } | { s: 'waiting'; checkout: string } | { s: 'paid' } | { s: 'failed'; message: string };

interface PayNowButtonProps {
  orderId: string;
  balance: number;
  defaultPhone?: string;
  /** Called once Safaricom confirms the payment. */
  onPaid?: () => void;
  className?: string;
  label?: string;
}

const field = 'w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-jungle focus:outline-none';

/** "Pay with M-Pesa": sends a prompt to the customer's phone and waits for Safaricom's answer. */
export function PayNowButton({ orderId, balance, defaultPhone = '', onPaid, className, label = 'Pay with M-Pesa' }: PayNowButtonProps) {
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(defaultPhone);
  const [amount, setAmount] = useState(String(balance));
  const [step, setStep] = useState<Step>({ s: 'form' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const onPaidRef = useRef(onPaid);
  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  // Poll every 4 s for up to 2 minutes while the customer enters their PIN.
  useEffect(() => {
    if (step.s !== 'waiting') return;
    let tries = 0;
    const t = setInterval(async () => {
      tries += 1;
      try {
        const res = await fetch(`/api/mpesa/pay?checkout=${encodeURIComponent(step.checkout)}`, { cache: 'no-store' });
        const body = (await res.json()) as Result<{ state: 'pending' | 'paid' | 'failed' }>;
        if (body.ok && body.data.state === 'paid') {
          setStep({ s: 'paid' });
          onPaidRef.current?.();
        } else if (body.ok && body.data.state === 'failed') {
          setStep({ s: 'failed', message: 'The payment was cancelled or did not go through. You can try again.' });
        }
      } catch {
        // keep waiting
      }
      if (tries >= 30) setStep({ s: 'failed', message: 'We have not heard back from M-Pesa yet. If money left your account, it will show on your order shortly; otherwise please try again.' });
    }, 4000);
    return () => clearInterval(t);
  }, [step]);

  const close = () => {
    setOpen(false);
    setStep({ s: 'form' });
    setError('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/mpesa/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, phone, amount: Number(amount) }),
      });
      const body = (await res.json()) as Result<{ checkoutRequestId: string }>;
      if (body.ok) setStep({ s: 'waiting', checkout: body.data.checkoutRequestId });
      else setError(body.error);
    } catch {
      setError('You appear to be offline. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (balance <= 0) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className ?? 'inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-[11px] font-bold uppercase tracking-wider'}
      >
        <Smartphone className="w-3.5 h-3.5" aria-hidden /> {label}
      </button>
      <Modal open={open} onClose={close} label="Pay with M-Pesa" dismissOnBackdrop={step.s !== 'form'} className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-jungle">Pay for order {orderId}</h2>
        <p className="text-xs text-slateink mt-1">Balance: {fmtKES(balance)}</p>

        {step.s === 'form' && (
          <form onSubmit={submit} className="space-y-4 mt-5">
            {error && <div className="px-4 py-2.5 rounded-xl bg-coral-soft text-coral text-xs font-bold">{error}</div>}
            <label className="block">
              <span className="block text-xs font-bold text-ink mb-1">M-Pesa phone number</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" required placeholder="0712 345 678" autoComplete="tel" className={field} />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-ink mb-1">Amount (KES)</span>
              <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min={1} max={balance} step={1} required className={field} />
              <span className="block text-[10px] text-slateink mt-1">Pay the full balance or part of it.</span>
            </label>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={close} className="px-4 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slateink">Cancel</button>
              <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-full bg-orangebrand hover:bg-orangebrand-dark text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60">
                {busy ? 'Sending…' : 'Send payment prompt'}
              </button>
            </div>
          </form>
        )}

        {step.s === 'waiting' && (
          <div className="mt-6 text-center space-y-3">
            <Smartphone className="w-10 h-10 text-jungle mx-auto animate-pulse" aria-hidden />
            <p className="text-sm font-bold text-ink">Check your phone</p>
            <p className="text-xs text-slateink">Enter your M-Pesa PIN on the prompt we just sent. This page updates by itself once the payment goes through.</p>
          </div>
        )}

        {step.s === 'paid' && (
          <div className="mt-6 text-center space-y-3" role="status">
            <div className="w-12 h-12 rounded-full bg-jungle text-white flex items-center justify-center mx-auto text-xl" aria-hidden>✓</div>
            <p className="text-sm font-bold text-jungle">Payment received. Thank you!</p>
            <button type="button" onClick={close} className="px-5 py-2.5 rounded-full bg-jungle text-white text-xs font-bold uppercase">Done</button>
          </div>
        )}

        {step.s === 'failed' && (
          <div className="mt-6 space-y-4">
            <p className="text-xs text-coral font-bold">{step.message}</p>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={close} className="px-4 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slateink">Close</button>
              <button type="button" onClick={() => setStep({ s: 'form' })} className="px-5 py-2.5 rounded-full bg-orangebrand text-white text-xs font-bold uppercase">Try again</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
