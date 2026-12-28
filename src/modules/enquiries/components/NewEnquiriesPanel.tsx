'use client';

import { MessageSquare } from 'lucide-react';
import { Panel, PanelEmpty } from '@/shared/components/ui/Panel';
import { useRemote } from '@/shared/lib/use-store';
import { enquiriesRemote, isNewEnquiry, timeAgo } from '../services/enquiries.service';

/** Overview widget: unanswered messages from the Contact page. */
export function NewEnquiriesPanel() {
  const { data, loading, failed, refresh } = useRemote(enquiriesRemote);
  const fresh = data.filter(isNewEnquiry);
  return (
    <Panel
      title="New enquiries"
      subtitle={loading ? 'Loading…' : `${fresh.length} waiting for a reply`}
      href="/dashboard/enquiries"
      failed={failed}
      onRetry={() => void refresh()}
    >
      {!loading && fresh.length === 0 ? (
        <PanelEmpty>All messages answered.</PanelEmpty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {fresh.slice(0, 5).map((e) => (
            <li key={e.id} className="py-2.5 flex items-start gap-2.5 text-xs">
              <MessageSquare className="w-4 h-4 text-orangebrand shrink-0 mt-0.5" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-2">
                  <span className="font-semibold text-ink truncate">{e.name}</span>
                  <span className="text-[11px] text-slateink shrink-0">{timeAgo(e.createdAt)}</span>
                </span>
                <span className="block text-[11px] text-slateink truncate">{e.topic} · {e.message}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
