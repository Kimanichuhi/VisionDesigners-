/**
 * WhatsApp / SMS wrapper. Sending FAILS SILENTLY: every function resolves to a Result and
 * never throws, so a provider outage can never break a booking, a payment or a page.
 *
 * Two ways to deliver (server-only settings):
 *  1. NOTIFICATIONS_WEBHOOK_URL: receives { channel, to, message } and forwards it to any
 *     provider (WhatsApp Cloud API, Twilio...). Used first when set.
 *  2. Africa's Talking SMS: AFRICASTALKING_USERNAME + AFRICASTALKING_API_KEY (optional
 *     AFRICASTALKING_SENDER_ID). WhatsApp messages go out as SMS this way.
 * With neither, sends are skipped and logged.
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

const africasTalkingReady = () => !!(process.env.AFRICASTALKING_USERNAME && process.env.AFRICASTALKING_API_KEY);

/** Can the server send messages at all? */
export function notificationsConfigured(): boolean {
  return isEnabled('notifications') && (!!process.env.NOTIFICATIONS_WEBHOOK_URL || africasTalkingReady());
}

async function sendViaAfricasTalking(to: string, message: string): Promise<Result<void>> {
  const username = process.env.AFRICASTALKING_USERNAME!;
  const host = username === 'sandbox' ? 'https://api.sandbox.africastalking.com' : 'https://api.africastalking.com';
  const form = new URLSearchParams({ username, to: `+${toInternationalDigits(to)}`, message });
  if (process.env.AFRICASTALKING_SENDER_ID) form.set('from', process.env.AFRICASTALKING_SENDER_ID);
  try {
    const res = await fetch(`${host}/version1/messaging`, {
      method: 'POST',
      headers: { apiKey: process.env.AFRICASTALKING_API_KEY!, Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => null)) as { SMSMessageData?: { Recipients?: { status?: string }[] } } | null;
    const status = body?.SMSMessageData?.Recipients?.[0]?.status;
    if (!res.ok || (status && status !== 'Success')) {
      logger.warn('notifications', `Africa's Talking: HTTP ${res.status} ${status ?? ''}`);
      return fail('The SMS could not be sent.');
    }
    return ok(undefined);
  } catch (error) {
    logger.warn('notifications', `Africa's Talking send failed: ${errorMessage(error)}`);
    return fail('The SMS could not be sent.');
  }
}

export async function sendMessage(channel: NotificationChannel, to: string, message: string): Promise<Result<void>> {
  if (!isEnabled('notifications')) return fail('Notifications are switched off.');
  if (toInternationalDigits(to).length < 11) return fail('No valid phone number.');
  const url = process.env.NOTIFICATIONS_WEBHOOK_URL;
  if (!url) {
    if (africasTalkingReady()) return sendViaAfricasTalking(to, message);
    logger.info('notifications', `Skipped ${channel} message: no SMS/WhatsApp provider is set up.`);
    return fail('Messages are not set up yet.');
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
