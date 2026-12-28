import type { Metadata } from 'next';
import { LoginForm, safeNext, type AuthTab } from '@/modules/auth';

export const metadata: Metadata = { title: 'Sign In', robots: { index: false } };

const TABS: AuthTab[] = ['signin', 'signup', 'forgot'];
const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : undefined);

/** /login?tab=signup  ·  /login?next=/dashboard/clients  ·  /login?error=link (expired email link) */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const tab = TABS.find((t) => t === one(params.tab)) ?? 'signin';
  const notice = one(params.error) === 'link' ? 'That link has expired or was already used. Please sign in or request a new one.' : undefined;
  return <LoginForm initialTab={tab} next={safeNext(one(params.next))} notice={notice} />;
}
