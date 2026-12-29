import type { BookingStatus } from '@/modules/bookings';
import type { EnquiryStatus } from '@/modules/enquiries';
import type { OrderStage } from '@/modules/measurements';

/** A website account, with what the shop knows about it. From admin_customer_accounts(). */
export interface CustomerAccount {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'client';
  /** ISO timestamps */
  joinedAt: string;
  lastSignInAt: string | null;
  emailConfirmedAt: string | null;
  /** Phone from their most recent booking ('' if they have never booked). */
  phone: string;
  bookingsCount: number;
  lastBookingDate: string | null;
  enquiriesCount: number;
  ordersCount: number;
}

export interface CustomerBooking {
  id: string;
  date: string;
  service: string;
  status: BookingStatus;
  phone: string;
  notes: string;
}

export interface CustomerEnquiry {
  id: string;
  topic: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
}

export interface CustomerOrder {
  id: string;
  orderDesc: string;
  status: OrderStage;
  due: string | null;
  total: number;
  paid: number;
}

/** Everything linked to one account. From admin_customer_detail(). */
export interface CustomerDetail {
  bookings: CustomerBooking[];
  enquiries: CustomerEnquiry[];
  orders: CustomerOrder[];
}
