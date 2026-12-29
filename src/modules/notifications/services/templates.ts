/** The wording of every automatic message. Kept short: one SMS is 160 characters. */
import { fmtKES } from '@/shared/lib/format';

const first = (name: string) => name.trim().split(/\s+/)[0] || 'there';
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

/** Stages that tell the customer something they need to act on. */
export const NOTIFY_STAGES = ['Basted Fitting', 'Ready for Pickup'] as const;

export function orderStageMessage(o: { name: string; id: string; status: string; total: number; paid: number }): string | null {
  const bal = Math.max(0, o.total - o.paid);
  if (o.status === 'Basted Fitting') {
    return `Hi ${first(o.name)}, your suit ${o.id} is ready for its fitting at Vision Designers, Ol Kalou. Reply or call us to agree a time.`;
  }
  if (o.status === 'Ready for Pickup') {
    return `Hi ${first(o.name)}, great news: your suit ${o.id} is ready for pickup at Vision Designers, Ol Kalou.${bal ? ` Balance due: ${fmtKES(bal)}.` : ' It is fully paid.'}`;
  }
  return null;
}

export function bookingConfirmedMessage(b: { name: string; id: string; date: string; time: string | null }): string {
  return `Hi ${first(b.name)}, your Vision Designers appointment ${b.id} on ${day(b.date)}${b.time ? ` at ${b.time}` : ''} is confirmed. See you in Ol Kalou!`;
}

export function bookingReminderMessage(b: { name: string; id: string; date: string; time: string | null }): string {
  return `Reminder: ${first(b.name)}, your Vision Designers fitting is tomorrow, ${day(b.date)}${b.time ? ` at ${b.time}` : ''}. Need to change it? Reply or call us.`;
}
