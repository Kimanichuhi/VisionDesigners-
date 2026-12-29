import type { NextRequest } from 'next/server';
import { updateSession } from '@/shared/lib/supabase/proxy';

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only where the server reads the login: signed-in areas, sign-in pages and the API.
  // Public pages are pre-built and the browser keeps its own login fresh, so skipping them
  // lets those pages come straight from the CDN (faster, and no work on every page view).
  matcher: ['/dashboard/:path*', '/account/:path*', '/login', '/reset-password', '/auth/:path*', '/api/:path*'],
};
