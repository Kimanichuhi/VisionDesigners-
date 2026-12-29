import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { accessRedirect, ClientAccount, getSessionFor } from '@/modules/auth';
import { mpesaEnabled } from '@/modules/payments/server';
import { FallbackCard } from '@/shared/components/FallbackCard';
import { NOT_CONFIGURED } from '@/shared/lib/supabase/config';
import { createSupabaseServer } from '@/shared/lib/supabase/server';

export const metadata: Metadata = { title: 'My Vision Account', robots: { index: false } };

export default async function Page() {
  await connection(); // always check per request
  const supabase = await createSupabaseServer();
  if (!supabase) return <FallbackCard title="Accounts are not available yet" message={NOT_CONFIGURED} />;
  const session = await getSessionFor(supabase);
  const target = accessRedirect(session, 'client', '/account');
  if (target || !session) redirect(target ?? '/login');
  return <ClientAccount session={session} payEnabled={mpesaEnabled()} />;
}
