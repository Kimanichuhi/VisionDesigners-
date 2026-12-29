export type BookingStatus = 'Pending' | 'Confirmed' | 'Completed';

export interface Booking {
  id: string;
  name: string;
  phone: string;
  email: string;
  date: string;
  /** "10:00", or null for a day-only request */
  time: string | null;
  service: string;
  notes: string;
  status: BookingStatus;
}

/** What a customer submits from the booking form. */
export interface BookingInput {
  name: string;
  phone: string;
  email?: string;
  date: string;
  time?: string;
  service?: string;
  notes?: string;
}
