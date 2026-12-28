'use client';

import { useState } from 'react';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { whatsappUrl } from '@/modules/notifications';
import { RemoteGate } from '@/shared/components/ui/RemoteGate';
import { showToast } from '@/shared/lib/toast';
import { useRemote } from '@/shared/lib/use-store';
import { enquiriesRemote, setEnquiryStatus, timeAgo } from '../services/enquiries.service';
import { ENQUIRY_STATUSES, type Enquiry, type EnquiryStatus } from '../types';
import { EnquiryStatusBadge } from './EnquiryStatusBadge';

type Filter = EnquiryStatus | 'All';

/** Enquiries tab: messages from the Contact page, newest first, with reply shortcuts. */
export function EnquiriesInbox() {
  const remote = useRemote(enquiriesRemote);
  const [filter, setFilter] = useState<Filter>('New');
  const [openId, setOpenId] = useState<string | null>(null);
  const counts = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s, remote.data.filter((e) => e.status === s).length]));
  const list = filter === 'All' ? remote.data : remote.data.filter((e) => e.status === filter);

  const update = async (e: Enquiry, status: EnquiryStatus) => {
    const r = await setEnquiryStatus(e, status);
    showToast(r.ok ? `${e.id} marked ${status.toLowerCase()}.` : r.error);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter enquiries">
        {(['New', 'Replied', 'Closed', 'All'] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${filter === f ? 'bg-jungle border-jungle text-white' : 'bg-white border-slate-200 text-slateink hover:border-jungle/40'}`}
          >
            {f}
            <span className={`ml-1.5 tabular-nums ${filter === f ? 'text-white/80' : 'text-slateink/70'}`}>{f === 'All' ? remote.data.length : counts[f]}</span>
          </button>
        ))}
      </div>

      <RemoteGate state={remote} name="Enquiries">
        <div className="bg-white border border-slate-200 rounded-2xl soft-card-shadow divide-y divide-slate-100">
          {list.length === 0 && <p className="p-8 text-center text-xs text-slateink">No {filter === 'All' ? '' : filter.toLowerCase() + ' '}enquiries.</p>}
          {list.map((e) => {
            const open = openId === e.id;
            const reply = `Hello ${e.name.split(' ')[0]}, thank you for contacting Vision Designers about "${e.topic}". `;
            return (
              <article key={e.id} className={`p-4 sm:p-5 ${e.status === 'New' ? 'bg-orangebrand-soft/30' : ''}`}>
                <button type="button" onClick={() => setOpenId(open ? null : e.id)} aria-expanded={open} className="w-full text-left flex items-start gap-3">
                  <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${e.status === 'New' ? 'bg-orangebrand' : 'bg-transparent'}`} aria-hidden />
                  <span className="flex-1 min-w-0">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className={`text-sm text-ink ${e.status === 'New' ? 'font-bold' : 'font-semibold'}`}>{e.name}</span>
                      <span className="text-[11px] text-slateink">{e.topic}</span>
                      <EnquiryStatusBadge status={e.status} />
                    </span>
                    <span className={`block text-xs text-slateink mt-1 ${open ? 'whitespace-pre-wrap' : 'truncate'}`}>{e.message}</span>
                  </span>
                  <span className="text-[11px] text-slateink shrink-0 whitespace-nowrap">{timeAgo(e.createdAt)}</span>
                </button>

                {open && (
                  <div className="mt-4 ml-5 flex flex-wrap items-center gap-2 text-xs">
                    {e.phone && (
                      <>
                        <a href={whatsappUrl(e.phone, reply)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-jungle text-white font-semibold">
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                        <a href={`tel:${e.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mist text-ink font-semibold">
                          <Phone className="w-3.5 h-3.5" /> {e.phone}
                        </a>
                      </>
                    )}
                    {e.email && (
                      <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.topic} (${e.id})`)}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-mist text-ink font-semibold">
                        <Mail className="w-3.5 h-3.5" /> {e.email}
                      </a>
                    )}
                    <span className="flex-1" />
                    {e.status !== 'Replied' && (
                      <button type="button" onClick={() => void update(e, 'Replied')} className="px-3 py-1.5 rounded-lg border border-jungle text-jungle font-semibold hover:bg-jungle-soft">
                        Mark replied
                      </button>
                    )}
                    {e.status !== 'Closed' ? (
                      <button type="button" onClick={() => void update(e, 'Closed')} className="px-3 py-1.5 rounded-lg border border-slate-200 text-slateink font-semibold hover:bg-mist">
                        Close
                      </button>
                    ) : (
                      <button type="button" onClick={() => void update(e, 'New')} className="px-3 py-1.5 rounded-lg border border-slate-200 text-slateink font-semibold hover:bg-mist">
                        Reopen
                      </button>
                    )}
                    <span className="w-full text-[11px] text-slateink/80">{e.id} · received {new Date(e.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </RemoteGate>
    </section>
  );
}
