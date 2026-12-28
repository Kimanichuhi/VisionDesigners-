import type { NextRequest } from 'next/server';
import { updateSession } from '@/shared/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Everything except static files, images and the service worker / manifest.
  matcher: ['/((?!_next/static|_next/image|icons/|images/|favicon.ico|sw.js|manifest.json|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
