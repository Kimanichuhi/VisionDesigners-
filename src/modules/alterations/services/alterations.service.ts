import { logger } from '@/shared/lib/logger';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import { ALTERATION_STATUSES, ALTERATION_TYPES, type AlterationInput, type AlterationTicket } from '../types';

type AlterationRow = Omit<AlterationTicket, 'due'> & { due: string | null };
const fromRow = (r: AlterationRow): AlterationTicket => ({ ...r, due: r.due ?? '', fee: Number(r.fee) });

async function loadAlterations(): Promise<Result<AlterationTicket[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb
    .from('alterations')
    .select('id, client, garment, type, due, fee, status')
    .order('created_at', { ascending: false });
  if (error) {
    logger.error('alterations', error);
    return fail('Could not load alteration tickets.');
  }
  return ok((data as AlterationRow[]).map(fromRow));
}

export const alterationsRemote = createRemoteCollection<AlterationTicket[]>([], loadAlterations);

export const isOpenTicket = (t: AlterationTicket): boolean => t.status !== 'Completed';

export async function addAlterationTicket(input: AlterationInput): Promise<Result<AlterationTicket>> {
  const client = input.client.trim();
  const garment = input.garment.trim();
  const fee = Number(input.fee);
  if (!client || !garment) return fail('Client and garment are required.');
  if (!ALTERATION_TYPES.includes(input.type)) return fail('Unknown alteration type.');
  if (!Number.isFinite(fee) || fee < 0) return fail('Fee must be zero or more.');
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb
    .from('alterations')
    .insert({ client, garment, type: input.type, due: input.due || null, fee: Math.round(fee) })
    .select('id, client, garment, type, due, fee, status')
    .single();
  if (error) {
    logger.error('alterations', error);
    return fail('Could not log the ticket.');
  }
  void alterationsRemote.refresh();
  return ok(fromRow(data as AlterationRow));
}

/** Pending -> In Progress -> Completed -> Pending */
export async function cycleAlterationStatus(ticket: AlterationTicket): Promise<Result<void>> {
  const i = ALTERATION_STATUSES.indexOf(ticket.status);
  const next = ALTERATION_STATUSES[(i + 1) % ALTERATION_STATUSES.length];
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('alterations').update({ status: next }).eq('id', ticket.id);
  if (error) {
    logger.error('alterations', error);
    return fail('Could not update the ticket.');
  }
  void alterationsRemote.refresh();
  return ok(undefined);
}
