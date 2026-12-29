import { logger } from '@/shared/lib/logger';
import { isNetworkError, NEEDS_CONNECTION } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { CustomerAccount, CustomerDetail } from '../types';

interface AccountRow {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'client';
  created_at: string;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  phone: string;
  bookings_count: number;
  last_booking_date: string | null;
  enquiries_count: number;
  orders_count: number;
}

/** Every account (staff only, checked by the database function), newest first. */
async function loadCustomers(): Promise<Result<CustomerAccount[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.rpc('admin_customer_accounts');
  if (error) {
    logger.error('customers', error);
    return fail('Could not load customer accounts.');
  }
  return ok(
    ((data ?? []) as AccountRow[]).map((r) => ({
      id: r.id,
      email: r.email,
      name: r.full_name,
      role: r.role,
      joinedAt: r.created_at,
      lastSignInAt: r.last_sign_in_at,
      emailConfirmedAt: r.email_confirmed_at,
      phone: r.phone ?? '',
      bookingsCount: r.bookings_count ?? 0,
      lastBookingDate: r.last_booking_date ? String(r.last_booking_date).slice(0, 10) : null,
      enquiriesCount: r.enquiries_count ?? 0,
      ordersCount: r.orders_count ?? 0,
    })),
  );
}

export const customersRemote = createRemoteCollection<CustomerAccount[]>([], loadCustomers, { cache: 'customers' });

/** Bookings, messages and tailoring orders linked to one account. */
export async function loadCustomerDetail(id: string): Promise<Result<CustomerDetail>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.rpc('admin_customer_detail', { p_user: id });
  if (error) {
    logger.error('customers', error);
    return fail('Could not load this customer’s history.');
  }
  const d = (data ?? {}) as Partial<CustomerDetail>;
  return ok({ bookings: d.bookings ?? [], enquiries: d.enquiries ?? [], orders: d.orders ?? [] });
}

/** Display name: their sign-up name, else the part of the email before @. */
export const displayName = (c: Pick<CustomerAccount, 'name' | 'email'>): string => c.name.trim() || c.email.split('@')[0] || 'Unnamed';

export function fmtDateTime(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Joined within the last 7 days. */
export const isNewCustomer = (c: CustomerAccount, now = Date.now()): boolean => now - new Date(c.joinedAt).getTime() < 7 * 86_400_000;

export function filterCustomers(list: CustomerAccount[], query: string): CustomerAccount[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const digits = q.replace(/\D/g, '');
  return list.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (digits.length >= 3 && c.phone.replace(/\D/g, '').includes(digits)),
  );
}

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

/** Download the list as a spreadsheet-friendly CSV. */
export function exportCustomersCsv(list: CustomerAccount[]): void {
  const head = ['Name', 'Email', 'Phone', 'Type', 'Joined', 'Last sign-in', 'Email confirmed', 'Bookings', 'Messages', 'Orders'];
  const rows = list.map((c) => [
    displayName(c),
    c.email,
    c.phone,
    c.role === 'admin' ? 'Staff' : 'Customer',
    c.joinedAt.slice(0, 10),
    c.lastSignInAt?.slice(0, 10) ?? '',
    c.emailConfirmedAt ? 'Yes' : 'No',
    c.bookingsCount,
    c.enquiriesCount,
    c.ordersCount,
  ]);
  const csv = [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Show (or stop showing) an order in this customer's portal. */
export async function linkOrder(orderId: string, accountId: string | null): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.rpc('link_order_to_account', { p_order: orderId, p_user: accountId });
  if (error) {
    logger.error('customers', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not update the order. Has the latest database update been run?');
  }
  return ok(undefined);
}
