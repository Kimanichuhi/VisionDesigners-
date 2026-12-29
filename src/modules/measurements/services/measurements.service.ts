import { notifyOrderStage, NOTIFY_STAGES } from '@/modules/notifications';
import { VD_LOGO_DARK_SVG } from '@/shared/components/VdLogo';
import { showToast } from '@/shared/lib/toast';
import { escapeHtml, fmtKES } from '@/shared/lib/format';
import { errorMessage, logger } from '@/shared/lib/logger';
import { printHtml } from '@/shared/lib/print';
import { createRemoteCollection } from '@/shared/lib/remote';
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
export const clientsRemote = createRemoteCollection<ClientRecord[]>([], loadClients);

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

  try {
    const query = input.id ? sb.from('clients').update(row).eq('id', input.id) : sb.from('clients').insert(row);
    const { data, error } = await query.select().single();
    if (error) {
      logger.error('measurements', error);
      return fail('Could not save the record. Check your connection and try again.');
    }
    void clientsRemote.refresh();
    return ok(fromRow(data as ClientRow));
  } catch (error) {
    return fail(errorMessage(error));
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
  const r = await notifyOrderStage(orderId);
  if (r.sent) showToast(r.message);
  else if (!/Already told|No message/.test(r.message)) showToast(`Customer not texted: ${r.message}`);
}

/** Workshop board: change only the stage and/or tailor of an order. */
export async function updateOrder(id: string, patch: { status?: OrderStage; assignedTo?: string }): Promise<Result<ClientRecord>> {
  if (patch.status && !ORDER_STAGES.includes(patch.status)) return fail('Unknown order status.');
  const row = {
    ...(patch.status && { status: patch.status }),
    ...(patch.assignedTo !== undefined && { assigned_to: patch.assignedTo.trim().slice(0, 60) }),
  };
  if (Object.keys(row).length === 0) return fail('Nothing to change.');
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('clients').update(row).eq('id', id).select().single();
  if (error) {
    logger.error('measurements', error);
    return fail('Could not update the order.');
  }
  // Refresh so every tab sees the change.
  void clientsRemote.refresh();
  return ok(fromRow(data as ClientRow));
}
