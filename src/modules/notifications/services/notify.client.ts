/** Browser side: ask the server to text a customer (the server checks it is staff asking). */
import type { Result } from '@/shared/types/result';

export interface NotifyResult {
  sent: boolean;
  message: string;
  /** The request never got an answer (no connection). */
  offline?: boolean;
}

async function post(url: string, body: unknown): Promise<NotifyResult> {
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const r = (await res.json()) as Result<{ sent: boolean; message: string }>;
    return r.ok ? r.data : { sent: false, message: r.error };
  } catch {
    return { sent: false, message: 'Could not reach the server to send the message.', offline: true };
  }
}

/** After an order moves to a stage the customer should hear about. */
export const notifyOrderStage = (orderId: string) => post('/api/notify/order', { orderId });

/** After staff confirm an appointment. */
export const notifyBookingConfirmed = (bookingId: string) => post('/api/notify/booking', { bookingId });
