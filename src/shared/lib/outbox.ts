/**
 * Outbox: changes made without a connection are kept on this device and sent, in order,
 * when the connection comes back (modules/sync runs the sending).
 *
 * Rules that keep data correct:
 * - Only "safe to repeat" changes are queued after a request already left the device
 *   (updates, and inserts carrying a client_ref the database de-duplicates). Anything else
 *   is queued only when the device knew it was offline before sending.
 * - Records created offline get a temporary id (OFF-…). Later queued changes that use it are
 *   rewritten to the real id once the record reaches the server.
 * - A change belongs to the person signed in when it was made, and is only sent for them.
 */
import { fail, ok, type Result } from '../types/result';
import { cacheOwner } from './offline-cache';
import { createStore } from './storage';
import { showToast } from './toast';

/** Returned by a module's send function when the request never got an answer. */
export const OFFLINE_ERROR = '__offline__';
export const TEMP_PREFIX = 'OFF-';
/** For changes that cannot wait (deleting, online payments, website edits). */
export const NEEDS_CONNECTION = 'You are offline. This needs a connection: please try again when you are back online.';

export type OutboxState = 'pending' | 'failed' | 'check';

export interface OutboxOp {
  id: string;
  kind: string;
  /** What staff see in the sync panel, e.g. "Payment of KES 5,000 for VD-104". */
  label: string;
  payload: unknown;
  /** Temporary id of the record this change creates, if any. */
  tempId?: string;
  owner: string | null;
  createdAt: number;
  idempotent: boolean;
  state: OutboxState;
  error?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type OutboxHandler = (payload: any) => Promise<Result<unknown>>;

export const outboxStore = createStore<OutboxOp[]>([], { key: 'vd-outbox-v1' });

const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** A unique reference the database uses to ignore a repeated insert (client_ref column). */
export const newClientRef = (): string => uid();

/** A temporary id for a record created offline, e.g. "OFF-K3F9Q2". */
export const newTempId = (): string => `${TEMP_PREFIX}${uid().replace(/-/g, '').slice(0, 6).toUpperCase()}`;

export const isTempId = (id: unknown): boolean => typeof id === 'string' && id.startsWith(TEMP_PREFIX);

export const isOffline = (): boolean => typeof navigator !== 'undefined' && navigator.onLine === false;

/** True for "the request never got an answer" errors from fetch / supabase-js, in every browser. */
export function isNetworkError(error: unknown): boolean {
  if (!error) return false;
  const e = error as { name?: string; message?: string; details?: string };
  const text = `${e.name ?? ''} ${e.message ?? ''} ${e.details ?? ''} ${typeof error === 'string' ? error : ''}`;
  return /Failed to fetch|NetworkError|Load failed|fetch failed|Network request failed|ERR_INTERNET_DISCONNECTED|ERR_NETWORK/i.test(text);
}

/** For send functions: the offline marker for network errors, otherwise the friendly message. */
export const netFail = (error: unknown, message: string): Result<never> => (isNetworkError(error) ? fail(OFFLINE_ERROR) : fail(message));

/** Changes waiting for the person signed in now. */
export const myOps = (ops: OutboxOp[] = outboxStore.get()): OutboxOp[] => ops.filter((o) => o.owner === cacheOwner());

let flushRequest: (() => void) | null = null;
/** modules/sync registers how to send; services call requestSync() after queuing. */
export const setFlushRequester = (fn: () => void): void => {
  flushRequest = fn;
};
export const requestSync = (): void => flushRequest?.();

function enqueue(op: Omit<OutboxOp, 'id' | 'owner' | 'createdAt' | 'state'>): void {
  outboxStore.set((ops) => [...ops, { ...op, id: uid(), owner: cacheOwner(), createdAt: Date.now(), state: 'pending' }]);
  // After the screen's own "Saved" message, so this one is what people read.
  setTimeout(() => showToast(isOffline() ? 'Saved on this device. It will sync when you are back online.' : 'Saved. Sending to the server…'), 0);
  requestSync();
}

export interface QueueSpec {
  kind: string;
  label: string;
  payload: unknown;
  tempId?: string;
  /** Safe to send twice (update, or insert with a client_ref). */
  idempotent: boolean;
}

/**
 * Run a change now, or keep it for later when there is no connection.
 * `offline.value` is what the caller gets back when it was queued; `offline.apply` shows the
 * change on screen straight away (e.g. adds the new record to the list).
 */
export async function queueOrRun<T>(spec: QueueSpec, run: () => Promise<Result<T>>, offline: { value: T; apply?: () => void }): Promise<Result<T>> {
  const queue = () => {
    offline.apply?.();
    enqueue(spec);
    return ok(offline.value);
  };
  // Keep order: if earlier changes are still waiting, or this one points at a record that only
  // exists on this device, it must wait its turn.
  const waiting = myOps().some((o) => o.state === 'pending');
  const usesTemp = JSON.stringify(spec.payload ?? null).includes(`"${TEMP_PREFIX}`);
  if (isOffline() || waiting || usesTemp) return queue();

  let r: Result<T>;
  try {
    r = await run();
  } catch (error) {
    r = isNetworkError(error) ? fail(OFFLINE_ERROR) : fail('Something went wrong. Please try again.');
  }
  if (r.ok || r.error !== OFFLINE_ERROR) return r;
  if (spec.idempotent) return queue();
  return fail('The connection dropped while saving. Check whether it was saved before trying again.');
}

function replaceTempId(payload: unknown, tempId: string, realId: unknown): unknown {
  const json = JSON.stringify(payload ?? null);
  if (!json.includes(tempId)) return payload;
  return JSON.parse(json.split(JSON.stringify(tempId)).join(JSON.stringify(realId)));
}

const update = (id: string, patch: Partial<OutboxOp>) => outboxStore.set((ops) => ops.map((o) => (o.id === id ? { ...o, ...patch } : o)));
const remove = (id: string) => outboxStore.set((ops) => ops.filter((o) => o.id !== id));

export const discardOp = (id: string): void => remove(id);
export function retryOp(id: string): void {
  update(id, { state: 'pending', error: undefined });
  requestSync();
}

export interface FlushResult {
  sent: number;
  failed: number;
  /** True when it stopped because the connection is still down. */
  stillOffline: boolean;
}

/**
 * Send waiting changes for `owner`, oldest first. Only one tab sends at a time (Web Locks
 * where supported). Stops at the first network failure; a change the server refuses is marked
 * failed (with the reason) and the rest carry on.
 */
export async function flushOutbox(handlers: Record<string, OutboxHandler>, owner: string | null): Promise<FlushResult> {
  const result: FlushResult = { sent: 0, failed: 0, stillOffline: false };
  const work = async () => {
    for (;;) {
      // Re-read every time: another tab, a discard or a temp-id rewrite may have changed the list.
      const op = outboxStore.get().find((o) => o.state === 'pending' && o.owner === owner && handlers[o.kind]);
      if (!op) return;
      let r: Result<unknown>;
      try {
        r = await handlers[op.kind](op.payload);
      } catch (error) {
        r = isNetworkError(error) ? fail(OFFLINE_ERROR) : fail('Something went wrong while sending.');
      }
      if (r.ok) {
        remove(op.id);
        result.sent += 1;
        const realId = (r.data as { id?: unknown } | null | undefined)?.id;
        if (op.tempId && realId !== undefined) {
          outboxStore.set((ops) => ops.map((o) => ({ ...o, payload: replaceTempId(o.payload, op.tempId!, realId) })));
        }
        continue;
      }
      if (r.error === OFFLINE_ERROR) {
        if (op.idempotent) {
          result.stillOffline = true;
          return;
        }
        update(op.id, { state: 'check', error: 'The connection dropped while sending. Check whether it was saved, then send again or remove it.' });
        result.failed += 1;
        result.stillOffline = true;
        return;
      }
      update(op.id, { state: 'failed', error: r.error });
      result.failed += 1;
    }
  };
  const locks = typeof navigator !== 'undefined' ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
  if (locks) await locks.request('vd-outbox', work);
  else await work();
  return result;
}
