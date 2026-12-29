import { logger } from '@/shared/lib/logger';
import { isNetworkError, NEEDS_CONNECTION } from '@/shared/lib/outbox';
import { createRemoteCollection } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { Account, StaffRole } from '../types';

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  created_at: string;
}

/** Every account. RLS lets only admins see more than their own profile. */
async function loadAccounts(): Promise<Result<Account[]>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data, error } = await sb.from('profiles').select('id, email, full_name, role, created_at').order('created_at', { ascending: true });
  if (error) {
    logger.error('team', error);
    return fail('Could not load accounts.');
  }
  return ok((data as ProfileRow[]).map((r) => ({ id: r.id, email: r.email, name: r.full_name, role: r.role, createdAt: r.created_at })));
}

export const accountsRemote = createRemoteCollection<Account[]>([], loadAccounts, { cache: 'team' });

/** The signed-in user's id, so the UI can stop people changing their own access. */
export async function currentUserId(): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getClaims();
  return typeof data?.claims?.sub === 'string' ? data.claims.sub : null;
}

/** Give or remove staff access, through the set_user_role database function (admin only). */
export async function setRole(account: Account, role: StaffRole): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.rpc('set_user_role', { p_user: account.id, p_role: role });
  if (error) {
    logger.error('team', error);
    if (/own access/.test(error.message)) return fail('You cannot change your own access.');
    if (/Only staff/.test(error.message)) return fail('Only staff can change access.');
    return fail(isNetworkError(error) ? NEEDS_CONNECTION : 'Could not change access. Please try again.');
  }
  void accountsRemote.refresh();
  return ok(undefined);
}
