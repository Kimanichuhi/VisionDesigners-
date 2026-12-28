import Link from 'next/link';
import { MyBookings } from '@/modules/bookings';
import { ModuleErrorBoundary } from '@/shared/components/ModuleErrorBoundary';
import { VdLogo } from '@/shared/components/VdLogo';
import type { Session } from '../types';
import { SignOutButton } from './SignOutButton';

/** "My Vision Account": a signed-in client's appointments. The page checks the session on the server. */
export function ClientAccount({ session }: { session: Session }) {
  return (
    <div className="min-h-screen bg-alabaster w-full">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <VdLogo className="w-9 h-9" />
          <div>
            <div className="text-sm font-bold text-jungle uppercase">My Vision Account</div>
            <div className="text-[10px] text-slateink">{session.email}</div>
          </div>
        </Link>
        <div className="flex gap-2">
          <Link href="/book" className="px-4 py-2 rounded-full bg-orangebrand text-white text-xs font-bold uppercase">
            New Booking
          </Link>
          <SignOutButton variant="account" />
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 soft-card-shadow">
          <h2 className="text-xl font-bold text-jungle mb-4">
            {session.name ? `${session.name.split(' ')[0]}, your` : 'Your'} Appointments &amp; Order Status
          </h2>
          <ModuleErrorBoundary name="Appointments" feature="bookings">
            <MyBookings />
          </ModuleErrorBoundary>
        </div>
      </main>
    </div>
  );
}
