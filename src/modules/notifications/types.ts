export type NotificationChannel = 'whatsapp' | 'sms';

export interface OutgoingMessage {
  channel: NotificationChannel;
  /** Recipient phone, any common Kenyan format (0712..., +254712..., 254712...). */
  to: string;
  message: string;
}
