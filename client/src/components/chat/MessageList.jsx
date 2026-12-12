import { useEffect, useRef } from 'react';
import { Check, CheckCheck, AlertCircle } from 'lucide-react';
import { formatTime } from '../../utils/format.js';

function Status({ m, meId, otherId }) {
  if (m.sender !== meId) return null;
  if (m.failed) return <span className="inline-flex items-center gap-1 text-danger"><AlertCircle size={13} aria-hidden="true" /> Not sent</span>;
  if (m.pending) return <span>Sending…</span>;
  if (m.readBy?.includes(otherId)) return <span className="inline-flex items-center gap-1"><CheckCheck size={14} aria-hidden="true" /> Read</span>;
  return <span className="inline-flex items-center gap-1"><Check size={14} aria-hidden="true" /> {m.delivered ? 'Delivered' : 'Sent'}</span>;
}

export function MessageList({ messages, meId, otherId, hasMore, loadingMore, onLoadMore, onRetry }) {
  const endRef = useRef(null);
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [lastId]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-label="Messages">
      {hasMore && <div className="mb-3 text-center"><button type="button" className="btn-ghost btn-sm" onClick={onLoadMore} disabled={loadingMore}>{loadingMore ? 'Loading…' : 'Earlier messages'}</button></div>}
      <ul className="flex flex-col gap-2">
        {messages.map((m) => {
          const mine = m.sender === meId;
          return (
            <li key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
              <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3.5 py-2 text-[15px] leading-relaxed sm:max-w-[70%] ${mine ? 'bg-forest text-paper' : 'border border-line bg-paper'} ${m.failed ? 'opacity-70' : ''}`}>
                {m.content}
              </div>
              <p className="mt-0.5 flex items-center gap-2 px-1 text-xs text-muted">
                <span>{formatTime(m.createdAt)}</span>
                <Status m={m} meId={meId} otherId={otherId} />
                {m.failed && <button type="button" className="font-semibold underline" onClick={() => onRetry(m)}>Retry</button>}
              </p>
            </li>
          );
        })}
      </ul>
      <div ref={endRef} />
    </div>
  );
}
