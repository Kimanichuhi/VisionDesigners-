import { balanceOf, clientsRemote, type ClientRecord } from '@/modules/measurements';
import { ledgerRemote, PAYMENT_METHODS, type PaymentMethod } from '@/modules/payments';
import { errorMessage, logger } from '@/shared/lib/logger';
import { isNetworkError, NEEDS_CONNECTION } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import { WEDDING_STATUSES, type Wedding, type WeddingInput, type WeddingTotals } from '../types';

interface WeddingRow {
  id: string;
  title: string;
  wedding_date: string | null;
  contact_name: string;
  contact_phone: string;
  package: string;
  discount_pct: number;
  notes: string;
  status: Wedding['status'];
  created_at: string;
}

const fromRow = (r: WeddingRow): Wedding => ({
  id: r.id,
  title: r.title,
  weddingDate: r.wedding_date,
  contactName: r.contact_name,
  contactPhone: r.contact_phone,
  package: r.package,
  discountPct: Number(r.discount_pct),
  notes: r.notes,
  status: r.status,
  createdAt: r.created_at,
});

async function loadWeddings(): Promise<Result<Wedding[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('weddings').select('*').order('wedding_date', { ascending: true, nullsFirst: false });
  if (error) {
    logger.error('weddings', error);
    return fail(error.code === '42P01' ? 'Weddings need the latest database update (growth_features migration).' : 'Could not load weddings.');
  }
  return ok((data as WeddingRow[]).map(fromRow));
}

export const weddingsRemote = createRemoteCollection<Wedding[]>([], loadWeddings, { cache: 'weddings' });

export async function saveWedding(input: WeddingInput): Promise<Result<Wedding>> {
  const title = input.title.trim();
  if (!title) return fail('Give the wedding a name, e.g. “Kamau & Wanjiru”.');
  if (input.weddingDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.weddingDate)) return fail('Please choose a valid date.');
  const discount = Math.round(Number(input.discountPct) || 0);
  if (discount < 0 || discount > 50) return fail('Group discount must be between 0 and 50%.');
  if (!WEDDING_STATUSES.includes(input.status)) return fail('Unknown status.');
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const row = {
    title: title.slice(0, 120),
    wedding_date: input.weddingDate || null,
    contact_name: input.contactName.trim().slice(0, 100),
    contact_phone: input.contactPhone.trim().slice(0, 30),
    package: input.package.trim().slice(0, 80),
    discount_pct: discount,
    notes: input.notes.trim().slice(0, 1000),
    status: input.status,
  };
  const q = input.id ? sb.from('weddings').update(row).eq('id', input.id) : sb.from('weddings').insert(row);
  const { data, error } = await q.select('*').single();
  if (error) {
    logger.error('weddings', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not save the wedding.');
  }
  void weddingsRemote.refresh();
  return ok(fromRow(data as WeddingRow));
}

/** Deleting a wedding keeps the members' orders; they just stop being grouped. */
export async function deleteWedding(id: string): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('weddings').delete().eq('id', id);
  if (error) {
    logger.error('weddings', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not delete the wedding.');
  }
  void weddingsRemote.refresh();
  void clientsRemote.refresh();
  return ok(undefined);
}

/** One payment for the whole group, shared across members' balances (oldest order first). */
export async function recordGroupPayment(weddingId: string, amount: number, method: PaymentMethod, reference: string): Promise<Result<number>> {
  const value = Math.round(Number(amount));
  if (!Number.isFinite(value) || value <= 0) return fail('Amount must be more than zero.');
  if (!PAYMENT_METHODS.includes(method)) return fail('Unknown payment method.');
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  try {
    const { data, error } = await sb.rpc('apply_group_payment', { p_wedding: weddingId, p_amount: value, p_method: method, p_reference: reference.trim() });
    if (error) {
      logger.error('weddings', error);
      // The database explains amount problems in plain words ("That is more than the KES 12000 still owed").
      return fail(isNetworkError(error) ? NEEDS_CONNECTION : error.code === 'P0001' ? error.message : 'Could not record the group payment.');
    }
    void clientsRemote.refresh();
    void ledgerRemote.refresh();
    return ok(Number(data));
  } catch (e) {
    return fail(errorMessage(e));
  }
}

export const membersOf = (clients: ClientRecord[], weddingId: string): ClientRecord[] => clients.filter((c) => c.weddingId === weddingId);

export function weddingTotals(members: ClientRecord[]): WeddingTotals {
  return members.reduce<WeddingTotals>(
    (t, c) => ({
      members: t.members + 1,
      ready: t.ready + (c.status === 'Ready for Pickup' ? 1 : 0),
      total: t.total + c.total,
      paid: t.paid + c.paid,
      balance: t.balance + balanceOf(c),
    }),
    { members: 0, ready: 0, total: 0, paid: 0, balance: 0 },
  );
}

/** A price after the group discount, rounded to the nearest 50 shillings. */
export const discounted = (price: number, pct: number): number => Math.round((price * (1 - pct / 100)) / 50) * 50;
