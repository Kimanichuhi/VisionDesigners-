import { notifyOrderStage, NOTIFY_STAGES } from '@/modules/notifications';
import { VD_LOGO_DARK_SVG } from '@/shared/components/VdLogo';
import { showToast } from '@/shared/lib/toast';
import { escapeHtml, fmtKES } from '@/shared/lib/format';
import { errorMessage, logger } from '@/shared/lib/logger';
import { printHtml } from '@/shared/lib/print';
import { isNetworkError, isOffline, isTempId, myOps, NEEDS_CONNECTION, netFail, newClientRef, newTempId, OFFLINE_ERROR, outboxStore, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection, refreshLoadedRemote } from '@/shared/lib/remote';
import { insertOnce } from '@/shared/lib/supabase/insert-once';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { formatMeasurement, type Unit } from '@/shared/lib/units';
import { fail, ok, type Result } from '@/shared/types/result';
import { MEASUREMENT_FIELDS, ORDER_STAGES, type ClientInput, type ClientRecord, type Measurements, type OrderStage } from '../types';

/** Row shape of public.clients ("order" is a reserved word in SQL, hence order_desc). */
interface ClientRow {
  id: string;
  name: string;
  phone: string;
  order_desc: string;
  total: number;
  paid: number;
  mpesa: string;
  due: string | null;
  status: OrderStage;
  measurements: Measurements | null;
  created_at?: string;
  wedding_id?: string | null;
  wedding_role?: string;
  assigned_to?: string;
  fabric_code?: string | null;
  fabric_meters?: number | string;
  fabric_deducted_at?: string | null;
}

const fromRow = (r: ClientRow): ClientRecord => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  order: r.order_desc,
  total: Number(r.total),
  paid: Number(r.paid),
  mpesa: r.mpesa ?? '',
  due: r.due ?? '',
  status: r.status,
  measurements: r.measurements ?? {},
  createdAt: r.created_at,
  weddingId: r.wedding_id ?? null,
  weddingRole: r.wedding_role ?? '',
  assignedTo: r.assigned_to ?? '',
  fabricCode: r.fabric_code ?? null,
  fabricMeters: Number(r.fabric_meters ?? 0),
  fabricDeductedAt: r.fabric_deducted_at ?? null,
});

async function loadClients(): Promise<Result<ClientRecord[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('clients').select('*').order('created_at', { ascending: false });
  if (error) {
    logger.error('measurements', error);
    return fail('Could not load clients.');
  }
  return ok((data as ClientRow[]).map(fromRow));
}

/** All clients, shared by every widget that needs them (Clients tab, Payments, overview tiles). */
export const clientsRemote = createRemoteCollection<ClientRecord[]>([], loadClients, { cache: 'clients' });

export const balanceOf = (c: Pick<ClientRecord, 'total' | 'paid'>): number =>
  Math.max(0, Number(c.total || 0) - Number(c.paid || 0));

export function filterClients(list: ClientRecord[], query: string): ClientRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  return list.filter((c) => c.name.toLowerCase().includes(q) || c.order.toLowerCase().includes(q));
}

/** Create (no id) or update (with id) a client record. */
export async function saveClient(input: ClientInput): Promise<Result<ClientRecord>> {
  const name = input.name.trim();
  const phone = input.phone.trim();
  const order = input.order.trim();
  if (!name || !phone || !order) return fail('Name, phone and order are required.');
  if (!Number.isFinite(input.total) || !Number.isFinite(input.paid) || input.total < 0 || input.paid < 0) {
    return fail('Amounts must be zero or more.');
  }
  if (!ORDER_STAGES.includes(input.status)) return fail('Unknown order status.');

  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);

  const row = {
    name,
    phone,
    order_desc: order,
    total: Math.round(input.total),
    paid: Math.round(input.paid),
    status: input.status,
    mpesa: (input.mpesa ?? '').trim().toUpperCase(),
    due: input.due || null,
    measurements: input.measurements,
    // Newer columns: only sent when the form set them (keeps saving working on older databases).
    ...(input.weddingId !== undefined && { wedding_id: input.weddingId || null }),
    ...(input.weddingRole !== undefined && { wedding_role: input.weddingRole.trim().slice(0, 40) }),
    ...(input.assignedTo !== undefined && { assigned_to: input.assignedTo.trim().slice(0, 60) }),
    ...(input.fabricCode !== undefined && { fabric_code: input.fabricCode || null }),
    ...(input.fabricMeters !== undefined && { fabric_meters: Math.max(0, Math.min(50, Number(input.fabricMeters) || 0)) }),
  };

  const tempId = input.id ? undefined : newTempId();
  const payload: SaveClientPayload = { id: input.id, row, clientRef: input.id ? undefined : newClientRef() };
  const before = input.id ? clientsRemote.store.get().data.find((c) => c.id === input.id) : undefined;
  const local: ClientRecord = {
    ...before,
    ...input,
    id: input.id ?? tempId!,
    name,
    phone,
    order,
    mpesa: row.mpesa,
    due: input.due ?? '',
    createdAt: before?.createdAt ?? new Date().toISOString(),
    fabricDeductedAt: before?.fabricDeductedAt ?? null,
  };
  return queueOrRun(
    { kind: 'clients.save', label: `${input.id ? 'Changes to' : 'New order for'} ${name}${input.id ? ` (${input.id})` : ''}`, payload, tempId, idempotent: true },
    () => sendSaveClient(payload),
    {
      value: local,
      apply: () => clientsRemote.update((list) => (input.id ? list.map((c) => (c.id === input.id ? local : c)) : [local, ...list])),
    },
  );
}

interface SaveClientPayload {
  id?: string;
  row: Record<string, unknown>;
  clientRef?: string;
}

/** Network part of saveClient; also replayed by the offline outbox. */
async function sendSaveClient(p: SaveClientPayload): Promise<Result<ClientRecord>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  try {
    const { data, error } = p.id ? await sb.from('clients').update(p.row).eq('id', p.id).select().single() : await insertOnce<ClientRow>(sb, 'clients', p.row, p.clientRef);
    if (error || !data) {
      logger.error('measurements', error ?? 'no row returned');
      return netFail(error, 'Could not save the record. Check your connection and try again.');
    }
    void clientsRemote.refresh();
    return ok(fromRow(data as ClientRow));
  } catch (error) {
    return netFail(error, errorMessage(error));
  }
}

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export function exportClientsCsv(list: ClientRecord[]): Result<void> {
  try {
    const header = ['ID', 'Name', 'Phone', 'Order', 'Total KES', 'Paid KES', 'Status'];
    const rows = list.map((c) => [c.id, c.name, c.phone, c.order, c.total, c.paid, c.status].map(csvCell).join(','));
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vision-designers-clients.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return ok(undefined);
  } catch (error) {
    logger.error('measurements', error);
    return fail('Export failed.');
  }
}

export function printMeasurementSheet(c: ClientRecord, unit: Unit): void {
  const cells = MEASUREMENT_FIELDS.map(
    (f) => `<div style="border:1px solid #cbd5e1;padding:6px 10px;border-radius:6px;"><strong>${f}:</strong> ${escapeHtml(formatMeasurement(c.measurements?.[f], unit))}</div>`,
  ).join('');
  printHtml(`
    <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #0F4C3A;padding-bottom:12px;margin-bottom:16px;">
      <div style="width:44px;height:44px;">${VD_LOGO_DARK_SVG}</div>
      <div><h2 style="margin:0;color:#0F4C3A;">VISION DESIGNERS — MEASUREMENT SHEET</h2><div>Ol Kalou Town, Nyandarua • Client: ${escapeHtml(c.name)} (${escapeHtml(c.phone)})</div></div>
    </div>
    <p><strong>Order:</strong> ${escapeHtml(c.order)} | <strong>Status:</strong> ${escapeHtml(c.status)} | <strong>Total:</strong> ${fmtKES(c.total)} | <strong>Paid:</strong> ${fmtKES(c.paid)}</p>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px;">${cells}</div>`);
}

/**
 * After an order changes stage: if it is one the customer should hear about (fitting ready,
 * ready for pickup), text them and tell staff whether it went out.
 */
export async function announceStageChange(orderId: string, before: OrderStage | undefined, after: OrderStage): Promise<void> {
  if (before === after || !(NOTIFY_STAGES as readonly string[]).includes(after)) return;
  // Offline (or the order is not on the server yet): the text goes out when the change syncs.
  if (isOffline() || isTempId(orderId) || myOps().some((o) => o.state === 'pending')) {
    await queueOrRun({ kind: 'orders.notify', label: `Text the customer: order ${orderId} is ${after.toLowerCase()}`, payload: { orderId }, idempotent: true }, () => sendStageNotice({ orderId }), { value: undefined });
    return;
  }
  await sendStageNotice({ orderId });
}

/** Asks the server to text the customer (it sends at most once per stage). */
async function sendStageNotice(p: { orderId: string }): Promise<Result<void>> {
  const r = await notifyOrderStage(p.orderId);
  if (r.offline) return fail(OFFLINE_ERROR);
  if (r.sent) showToast(r.message);
  else if (!/Already told|No message/.test(r.message)) showToast(`Customer not texted: ${r.message}`);
  return ok(undefined);
}

/** Workshop board: change only the stage and/or tailor of an order. */
export async function updateOrder(id: string, patch: { status?: OrderStage; assignedTo?: string }): Promise<Result<ClientRecord>> {
  if (patch.status && !ORDER_STAGES.includes(patch.status)) return fail('Unknown order status.');
  const row = {
    ...(patch.status && { status: patch.status }),
    ...(patch.assignedTo !== undefined && { assigned_to: patch.assignedTo.trim().slice(0, 60) }),
  };
  if (Object.keys(row).length === 0) return fail('Nothing to change.');
  const before = clientsRemote.store.get().data.find((c) => c.id === id);
  if (!before) return fail('That order is no longer on the list.');
  const local: ClientRecord = { ...before, ...(patch.status && { status: patch.status }), ...(patch.assignedTo !== undefined && { assignedTo: patch.assignedTo.trim() }) };
  const what = patch.status ? `moved to ${patch.status}` : patch.assignedTo ? `given to ${patch.assignedTo}` : 'tailor removed';
  return queueOrRun({ kind: 'clients.update', label: `${before.name}'s order (${id}) ${what}`, payload: { id, row }, idempotent: true }, () => sendUpdateOrder({ id, row }), {
    value: local,
    apply: () => clientsRemote.update((list) => list.map((c) => (c.id === id ? local : c))),
  });
}

async function sendUpdateOrder(p: { id: string; row: Record<string, unknown> }): Promise<Result<ClientRecord>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('clients').update(p.row).eq('id', p.id).select().single();
  if (error) {
    logger.error('measurements', error);
    return netFail(error, 'Could not update the order.');
  }
  // Refresh so every tab sees the change.
  void clientsRemote.refresh();
  return ok(fromRow(data as ClientRow));
}

/** How the offline outbox sends this module's queued changes. */
export const measurementsOutbox = {
  'clients.save': sendSaveClient,
  'clients.update': sendUpdateOrder,
  'orders.notify': sendStageNotice,
};

export interface DeletionImpact {
  payments: number;
  paidTotal: number;
}

/** What else goes when an order is deleted (its payment history), for the confirm dialog. */
export async function orderDeletionImpact(id: string): Promise<Result<DeletionImpact>> {
  if (isTempId(id)) return ok({ payments: 0, paidTotal: 0 });
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('order_payments').select('amount').eq('client_id', id);
  if (error) {
    // Older database without the payments ledger: nothing else is removed.
    if (error.code === '42P01') return ok({ payments: 0, paidTotal: 0 });
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not check this order’s payments.');
  }
  const rows = (data ?? []) as { amount: number }[];
  return ok({ payments: rows.length, paidTotal: rows.reduce((s, r) => s + Number(r.amount), 0) });
}

/**
 * Staff only (enforced by the database). Removes the order, its measurements and its payment
 * history. Optionally puts fabric that was already taken off the stock back.
 */
export async function deleteOrder(order: ClientRecord, opts: { returnFabric?: boolean } = {}): Promise<Result<{ fabricReturned: boolean }>> {
  // Never reached the server: just drop it and its waiting changes from this device.
  if (isTempId(order.id)) {
    outboxStore.set((ops) => ops.filter((o) => o.tempId !== order.id && !JSON.stringify(o.payload ?? null).includes(`"${order.id}"`)));
    clientsRemote.update((list) => list.filter((c) => c.id !== order.id));
    return ok({ fabricReturned: false });
  }
  if (isOffline()) return fail(NEEDS_CONNECTION);
  if (myOps().some((o) => o.state === 'pending' && JSON.stringify(o.payload ?? null).includes(`"${order.id}"`))) {
    return fail('This order still has changes waiting to sync. Let them finish (or remove them from the sync list) first.');
  }
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('clients').delete().eq('id', order.id).select('id');
  if (error) {
    logger.error('measurements', error);
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not delete the order. Please try again.');
  }
  if (!data?.length) return fail('The order was not deleted. Only staff can delete orders.');

  let fabricReturned = false;
  if (opts.returnFabric && order.fabricDeductedAt && order.fabricCode && (order.fabricMeters ?? 0) > 0) {
    const r = await sb.rpc('adjust_fabric_stock', { p_code: order.fabricCode, p_delta: order.fabricMeters });
    fabricReturned = !r.error;
    if (r.error) logger.error('measurements', r.error);
  }
  clientsRemote.update((list) => list.filter((c) => c.id !== order.id));
  // Payments, reports, fabric stock and the workshop board all change.
  refreshLoadedRemote();
  return ok({ fabricReturned });
}
