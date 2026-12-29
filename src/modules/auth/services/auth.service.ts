/**
 * All auth logic lives here (Supabase Auth: email + password).
 * Staff are users whose public.profiles.role is 'admin'. Nobody can change their own role;
 * staff give or remove access on the dashboard's Team tab (set_user_role).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { errorMessage, logger } from '@/shared/lib/logger';
import { cacheOwner, ensureCacheOwner } from '@/shared/lib/offline-cache';
import { outboxStore } from '@/shared/lib/outbox';
import { resetAllRemote } from '@/shared/lib/remote';
import { getSupabase } from '@/shared/lib/supabase/client';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { fail, ok, type Result } from '@/shared/types/result';
import type { Role, Session } from '../types';

/** Where a signed-in user belongs. */
export const homeFor = (session: Pick<Session, 'role'>): string => (session.role === 'admin' ? '/dashboard' : '/account');

/** Only allow same-site paths as a post-login destination (blocks open redirects like //evil.com). */
export function safeNext(next: string | null | undefined): string | undefined {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return undefined;
  return next;
}

/** Read the verified session from any Supabase client (browser or server). */
export async function getSessionFor(sb: SupabaseClient): Promise<Session | null> {
  try {
    const { data, error } = await sb.auth.getClaims();
    const claims = data?.claims;
    if (error || !claims?.sub) return null;
    const { data: profile } = await sb.from('profiles').select('role, full_name').eq('id', claims.sub).maybeSingle();
    return {
      userId: claims.sub,
      role: profile?.role === 'admin' ? 'admin' : 'client',
      email: typeof claims.email === 'string' ? claims.email : '',
      name: profile?.full_name || undefined,
    };
  } catch (error) {
    logger.warn('auth', `Session check failed: ${errorMessage(error)}`);
    return null;
  }
}

/**
 * For protected layouts: where to send this visitor instead, or null if they may stay.
 * Signed out -> login (then back here); signed in with the wrong role -> their own area.
 */
export function accessRedirect(session: Session | null, required: Role, currentPath: string): string | null {
  if (!session) return `/login?next=${encodeURIComponent(currentPath)}`;
  if (session.role !== required) return homeFor(session);
  return null;
}

const origin = () => (typeof window === 'undefined' ? '' : window.location.origin);

export async function signIn(email: string, password: string): Promise<Result<Session>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) {
    if (error.code === 'email_not_confirmed') return fail('Please confirm your email first: check your inbox for the link.');
    return fail('Invalid email or password.');
  }
  const session = await getSessionFor(sb);
  return session ? ok(session) : fail('Signed in, but your profile could not be loaded. Please try again.');
}

/** Turns Supabase Auth error codes into messages a customer (or the shop owner) can act on. */
function signUpErrorMessage(code: string | undefined, message: string): string {
  switch (code) {
    case 'user_already_exists':
    case 'email_exists':
      return 'An account already exists with that email. Try signing in instead.';
    case 'weak_password':
      return 'Please choose a stronger password.';
    case 'email_address_invalid':
      return 'That email address was not accepted. Please use a real, personal email address.';
    case 'email_address_not_authorized':
      return 'Sign-up emails cannot be sent to this address yet. The shop needs to set up email sending (custom SMTP) in Supabase.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many sign-up attempts just now. Please wait a few minutes and try again.';
    case 'signup_disabled':
    case 'email_provider_disabled':
      return 'New accounts are not open at the moment.';
    case 'unexpected_failure':
      return 'Could not create the account because of a server problem. Please try again later.';
  }
  // Unknown problem: show Supabase's own reason in development so it can be fixed.
  return process.env.NODE_ENV === 'development'
    ? `Could not create the account: ${message}`
    : 'Could not create the account. Please try again.';
}

/** Returns the session, or null when Supabase requires email confirmation first. */
export async function signUp(name: string, email: string, phone: string, password: string): Promise<Result<Session | null>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  if (!name.trim() || !email.trim()) return fail('Name and email are required.');
  if (phone.replace(/\D/g, '').length < 9) return fail('Please enter a valid phone number.');
  if (password.length < 6) return fail('Password must be at least 6 characters.');
  const { data, error } = await sb.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: { data: { full_name: name.trim(), phone: phone.trim().slice(0, 30) }, emailRedirectTo: `${origin()}/auth/callback?next=/account` },
  });
  if (error) {
    logger.warn('auth', `Sign-up failed [${error.code ?? error.status}]: ${error.message}`);
    return fail(signUpErrorMessage(error.code, error.message));
  }
  if (!data.session) return ok(null);
  return ok(await getSessionFor(sb));
}

export async function requestPasswordReset(email: string): Promise<Result<string>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${origin()}/auth/callback?next=/reset-password`,
  });
  if (error) logger.warn('auth', `Reset request failed: ${error.message}`);
  // Same answer either way, so the form cannot be used to discover who has an account.
  return ok('If an account exists for that email, a reset link is on its way.');
}

export async function updatePassword(password: string): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  if (password.length < 6) return fail('Password must be at least 6 characters.');
  const { error } = await sb.auth.updateUser({ password });
  if (error) return fail(error.code === 'same_password' ? 'Choose a password different from your old one.' : 'Could not update the password. The link may have expired.');
  return ok(undefined);
}

export async function signOut(): Promise<void> {
  const me = cacheOwner();
  try {
    // 'local' works offline too: it forgets the session on this device.
    await getSupabase()?.auth.signOut({ scope: 'local' });
  } catch (error) {
    logger.warn('auth', `Sign-out failed: ${errorMessage(error)}`);
  }
  resetAllRemote();
  // The next person on this device must not see (or send) this person's data.
  outboxStore.set((ops) => ops.filter((o) => o.owner !== me));
  await ensureCacheOwner(null);
}

export interface MyProfile {
  name: string;
  email: string;
  phone: string;
}

export async function loadMyProfile(): Promise<Result<MyProfile>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  const { data: claims } = await sb.auth.getClaims();
  const id = claims?.claims?.sub;
  if (!id) return fail('Please sign in again.');
  const { data, error } = await sb.from('profiles').select('full_name, email, phone').eq('id', id).maybeSingle();
  if (error || !data) {
    if (error) logger.warn('auth', error.message);
    return fail('Could not load your details.');
  }
  return ok({ name: data.full_name ?? '', email: data.email ?? '', phone: (data as { phone?: string }).phone ?? '' });
}

/** A customer updates their own name and phone (update_my_profile checks it is really them). */
export async function updateMyProfile(name: string, phone: string): Promise<Result<void>> {
  const sb = getSupabase();
  if (!sb) return fail(NOT_CONFIGURED);
  if (!name.trim()) return fail('Please enter your name.');
  if (phone.replace(/\D/g, '').length < 9) return fail('Please enter a valid phone number.');
  const { error } = await sb.rpc('update_my_profile', { p_name: name.trim(), p_phone: phone.trim() });
  if (error) {
    logger.warn('auth', error.message);
    return fail(/Phone/.test(error.message) ? 'Please enter a valid phone number.' : 'Could not save your details. Please try again.');
  }
  return ok(undefined);
}
