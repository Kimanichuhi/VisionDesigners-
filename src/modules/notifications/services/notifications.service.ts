/**
 * WhatsApp / SMS wrapper. Sending FAILS SILENTLY: every function resolves to a Result and
 * never throws, so a provider outage can never break a booking, a payment or a page.
 *
 * Delivery goes through one webhook (NOTIFICATIONS_WEBHOOK_URL, server-only) that receives
 * { channel, to, message } and forwards it to your provider (Africa's Talking, Twilio,
 * WhatsApp Cloud API...). Without it, sends are skipped and logged.
 */
import { isEnabled } from '@/shared/config/features';
import { errorMessage, logger } from '@/shared/lib/logger';
import { fail, ok, type Result } from '@/shared/types/result';
import type { NotificationChannel, OutgoingMessage } from '../types';

/** "0712 345 678" -> "254712345678" (the format wa.me and most SMS gateways expect). */
export function toInternationalDigits(phone: string): string {
  return phone.replace(/\D/g, '').replace(/^0/, '254');
}

/** A click-to-chat link. Works everywhere, needs no provider. */
export function whatsappUrl(phone: string, text?: string): string {
  const base = `https://wa.me/${toInternationalDigits(phone)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export async function sendMessage(channel: NotificationChannel, to: string, message: string): Promise<Result<void>> {
  if (!isEnabled('notifications')) return fail('Notifications are switched off.');
  const url = process.env.NOTIFICATIONS_WEBHOOK_URL;
  if (!url) {
    logger.info('notifications', `Skipped ${channel} message: NOTIFICATIONS_WEBHOOK_URL is not set.`);
    return fail('Notifications are not configured.');
  }
  try {
    const payload: OutgoingMessage = { channel, to: toInternationalDigits(to), message };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      logger.warn('notifications', `Provider answered HTTP ${res.status}`, { channel });
      return fail(`Provider answered HTTP ${res.status}.`);
    }
    return ok(undefined);
  } catch (error) {
    logger.warn('notifications', `Send failed: ${errorMessage(error)}`, { channel });
    return fail('Message could not be sent.');
  }
}

export const sendWhatsApp = (to: string, message: string) => sendMessage('whatsapp', to, message);
export const sendSms = (to: string, message: string) => sendMessage('sms', to, message);

/** Message the shop's own phone (SHOP_NOTIFY_PHONE). Server-side only. */
export async function notifyShop(message: string): Promise<Result<void>> {
  const shopPhone = process.env.SHOP_NOTIFY_PHONE;
  if (!shopPhone) return fail('SHOP_NOTIFY_PHONE is not set.');
  return sendWhatsApp(shopPhone, message);
}
