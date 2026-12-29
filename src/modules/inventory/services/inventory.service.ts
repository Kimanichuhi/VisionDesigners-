import { logger } from '@/shared/lib/logger';
import { isOffline, netFail, OFFLINE_ERROR, queueOrRun } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import { FABRIC_TYPES, type FabricRoll } from '../types';

/** A roll at or below this many meters is flagged as low stock. */
export const LOW_STOCK_METERS = 5;

const fromRow = (r: FabricRoll): FabricRoll => ({ ...r, meters: Number(r.meters), price: Number(r.price) });

async function loadFabrics(): Promise<Result<FabricRoll[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('fabrics').select('code, name, type, color, meters, price').order('created_at', { ascending: false });
  if (error) {
    logger.error('inventory', error);
    return fail('Could not load fabric inventory.');
  }
  return ok((data as FabricRoll[]).map(fromRow));
}

export const fabricsRemote = createRemoteCollection<FabricRoll[]>([], loadFabrics, { cache: 'fabrics' });

export const isLowStock = (roll: FabricRoll): boolean => roll.meters <= LOW_STOCK_METERS;

export async function addFabricRoll(input: FabricRoll): Promise<Result<FabricRoll>> {
  const roll: FabricRoll = {
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    type: input.type,
    color: input.color.trim(),
    meters: Number(input.meters),
    price: Math.round(Number(input.price)),
  };
  if (!roll.code || !roll.name || !roll.color) return fail('Code, name and color are required.');
  if (!FABRIC_TYPES.includes(roll.type)) return fail('Unknown fabric type.');
  if (!Number.isFinite(roll.meters) || roll.meters < 0 || !Number.isFinite(roll.price) || roll.price < 0) {
    return fail('Meters and price must be zero or more.');
  }
  if (fabricsRemote.store.get().data.some((f) => f.code === roll.code)) return fail(`A roll with code ${roll.code} already exists.`);
  return queueOrRun({ kind: 'fabrics.add', label: `New fabric roll ${roll.code} (${roll.name}, ${roll.meters} m)`, payload: roll, idempotent: false }, () => sendAddRoll(roll), {
    value: roll,
    apply: () => fabricsRemote.update((list) => [roll, ...list]),
  });
}

async function sendAddRoll(roll: FabricRoll): Promise<Result<FabricRoll>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.from('fabrics').insert(roll);
  if (error) {
    if (error.code === '23505') return fail(`A roll with code ${roll.code} already exists.`);
    logger.error('inventory', error);
    return netFail(error, 'Could not add the fabric roll.');
  }
  void fabricsRemote.refresh();
  return ok(roll);
}

/** Atomic in the database, so two devices adjusting at once cannot overwrite each other. */
export async function adjustFabricStock(code: string, deltaMeters: number): Promise<Result<void>> {
  const payload = { code, delta: deltaMeters };
  const label = `Fabric ${code}: ${deltaMeters > 0 ? '+' : ''}${deltaMeters} m`;
  // Adding/removing metres is not safe to send twice, so it is only kept for later when the
  // device already knows it is offline (see queueOrRun).
  const r = await queueOrRun({ kind: 'fabrics.adjust', label, payload, idempotent: false }, () => sendAdjust(payload), {
    value: undefined,
    apply: () => fabricsRemote.update((list) => list.map((f) => (f.code === code ? { ...f, meters: Math.max(0, Math.round((f.meters + deltaMeters) * 100) / 100) } : f))),
  });
  return r;
}

async function sendAdjust(p: { code: string; delta: number }): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.rpc('adjust_fabric_stock', { p_code: p.code, p_delta: p.delta });
  if (error) {
    logger.error('inventory', error);
    return netFail(error, 'Could not update stock.');
  }
  void fabricsRemote.refresh();
  return ok(undefined);
}

export const inventoryOutbox = { 'fabrics.add': sendAddRoll, 'fabrics.adjust': sendAdjust };
