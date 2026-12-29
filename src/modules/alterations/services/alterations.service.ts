import { logger } from '@/shared/lib/logger';
import { netFail, newClientRef, newTempId, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { insertOnce } from '@/shared/lib/supabase/insert-once';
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

export const alterationsRemote = createRemoteCollection<AlterationTicket[]>([], loadAlterations, { cache: 'alterations' });

export const isOpenTicket = (t: AlterationTicket): boolean => t.status !== 'Completed';

export async function addAlterationTicket(input: AlterationInput): Promise<Result<AlterationTicket>> {
  const client = input.client.trim();
  const garment = input.garment.trim();
  const fee = Number(input.fee);
  if (!client || !garment) return fail('Client and garment are required.');
  if (!ALTERATION_TYPES.includes(input.type)) return fail('Unknown alteration type.');
  if (!Number.isFinite(fee) || fee < 0) return fail('Fee must be zero or more.');
  const payload = { row: { client, garment, type: input.type, due: input.due || null, fee: Math.round(fee) }, clientRef: newClientRef() };
  const tempId = newTempId();
  const local: AlterationTicket = { id: tempId, client, garment, type: input.type, due: input.due || '', fee: Math.round(fee), status: ALTERATION_STATUSES[0] };
  return queueOrRun({ kind: 'alterations.add', label: `Alteration: ${garment} for ${client}`, payload, tempId, idempotent: true }, () => sendAddTicket(payload), {
    value: local,
    apply: () => alterationsRemote.update((list) => [local, ...list]),
  });
}

async function sendAddTicket(p: { row: Record<string, unknown>; clientRef: string }): Promise<Result<AlterationTicket>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await insertOnce<AlterationRow>(sb, 'alterations', p.row, p.clientRef, 'id, client, garment, type, due, fee, status');
  if (error || !data) {
    logger.error('alterations', error ?? 'no row returned');
    return netFail(error, 'Could not log the ticket.');
  }
  void alterationsRemote.refresh();
  return ok(fromRow(data));
}

/** Pending -> In Progress -> Completed -> Pending */
export async function cycleAlterationStatus(ticket: AlterationTicket): Promise<Result<void>> {
  const i = ALTERATION_STATUSES.indexOf(ticket.status);
  const next = ALTERATION_STATUSES[(i + 1) % ALTERATION_STATUSES.length];
  const payload = { id: ticket.id, status: next };
  return queueOrRun({ kind: 'alterations.status', label: `Alteration ${ticket.id} (${ticket.garment}) set to ${next}`, payload, idempotent: true }, () => sendTicketStatus(payload), {
    value: undefined,
    apply: () => alterationsRemote.update((list) => list.map((t) => (t.id === ticket.id ? { ...t, status: next } : t))),
  });
}

async function sendTicketStatus(p: { id: string; status: AlterationTicket['status'] }): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('alterations').update({ status: p.status }).eq('id', p.id);
  if (error) {
    logger.error('alterations', error);
    return netFail(error, 'Could not update the ticket.');
  }
  void alterationsRemote.refresh();
  return ok(undefined);
}

export const alterationsOutbox = { 'alterations.add': sendAddTicket, 'alterations.status': sendTicketStatus };
