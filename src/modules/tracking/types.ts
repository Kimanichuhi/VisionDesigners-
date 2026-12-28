import type { OrderStage } from '@/modules/measurements';

/** The public view of an order on "Track My Suit": first name only, no phone, no measurements. */
export interface TrackedOrder {
  id: string;
  firstName: string;
  order: string;
  status: OrderStage;
  due: string;
  total: number;
  paid: number;
}
