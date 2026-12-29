/** A signed-in customer's own orders. Row Level Security only returns orders linked to them. */
import type { Measurements, OrderStage } from '@/modules/measurements';
import { loadPayments, type OrderPayment } from '@/modules/payments';
import { logger } from '@/shared/lib/logger';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';

export interface MyOrder {
  id: string;
  name: string;
  phone: string;
  order: string;
  total: number;
  paid: number;
  due: string;
  status: OrderStage;
  measurements: Measurements;
  createdAt: string;
  payments: OrderPayment[];
}

interface Row {
  id: string;
  name: string;
  phone: string;
  order_desc: string;
  total: number;
  paid: number;
  due: string | null;
  status: OrderStage;
  measurements: Measurements | null;
  created_at: string;
}

async function loadMyOrders(): Promise<Result<MyOrder[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data: claims } = await sb.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) return fail('Please sign in again.');
  const { data, error } = await sb
    .from('clients')
    .select('id, name, phone, order_desc, total, paid, due, status, measurements, created_at')
    .eq('user_id', uid)
    .order('created_at', { ascending: false });
  if (error) {
    logger.error('portal', error);
    return fail('Could not load your orders.');
  }
  const rows = data as Row[];
  const pays = await loadPayments(rows.map((r) => r.id));
  const payments = pays.ok ? pays.data : [];
  return ok(
    rows.map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      order: r.order_desc,
      total: Number(r.total),
      paid: Number(r.paid),
      due: r.due ?? '',
      status: r.status,
      measurements: r.measurements ?? {},
      createdAt: r.created_at,
      payments: payments.filter((p) => p.clientId === r.id),
    })),
  );
}

export const myOrdersRemote = createRemoteCollection<MyOrder[]>([], loadMyOrders, { cache: 'my-orders' });
