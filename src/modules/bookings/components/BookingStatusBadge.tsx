import type { BookingStatus } from '../types';

const STYLE: Record<BookingStatus, string> = {
  Pending: 'bg-orangebrand-soft text-orangebrand',
  Confirmed: 'bg-jungle-soft text-jungle',
  Completed: 'bg-mist text-slateink',
};

/** Status pill: the word is always shown, so colour is never the only signal. */
export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold lowercase shrink-0 ${STYLE[status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  );
}
