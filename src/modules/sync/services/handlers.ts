/**
 * How each queued change is sent. Loaded only when there is something to send, so the
 * public website does not download the dashboard modules.
 */
import { alterationsOutbox } from '@/modules/alterations';
import { bookingsOutbox } from '@/modules/bookings';
import { enquiriesOutbox } from '@/modules/enquiries';
import { expensesOutbox } from '@/modules/expenses';
import { inventoryOutbox } from '@/modules/inventory';
import { measurementsOutbox } from '@/modules/measurements';
import { paymentsOutbox } from '@/modules/payments';
import type { OutboxHandler } from '@/shared/lib/outbox';

export const OUTBOX_HANDLERS: Record<string, OutboxHandler> = {
  ...measurementsOutbox,
  ...paymentsOutbox,
  ...expensesOutbox,
  ...alterationsOutbox,
  ...bookingsOutbox,
  ...enquiriesOutbox,
  ...inventoryOutbox,
};
