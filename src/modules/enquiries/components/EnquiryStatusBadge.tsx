import type { EnquiryStatus } from '../types';

const STYLE: Record<EnquiryStatus, string> = {
  New: 'bg-orangebrand-soft text-orangebrand',
  Replied: 'bg-jungle-soft text-jungle',
  Closed: 'bg-mist text-slateink',
};

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${STYLE[status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </span>
  );
}
