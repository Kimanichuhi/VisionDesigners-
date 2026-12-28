export type StaffRole = 'admin' | 'client';

/** One sign-in account (staff or customer), from public.profiles. */
export interface Account {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  /** ISO timestamp */
  createdAt: string;
}
