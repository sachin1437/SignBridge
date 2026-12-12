import { Link } from 'react-router-dom';
import { Check, Clock, UserPlus } from 'lucide-react';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { OnlineIndicator } from '../common/OnlineIndicator.jsx';

/** Discover-people row. Relationship drives which button is shown. */
export function UserCard({ user, actions, busy, onChange }) {
  const rel = user.relationship ?? { status: 'none' };
  const set = (relationship) => onChange({ ...user, relationship });

  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-4 last:border-0">
      <UserAvatar user={user} size="md" showStatus />
      <div className="min-w-0 flex-1">
        <Link to={`/app/u/${user.username}`} className="block truncate font-semibold hover:underline">{user.name}</Link>
        <p className="truncate text-sm text-muted">@{user.username} · <OnlineIndicator online={user.online} withLabel /></p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {rel.status === 'none' && (
          <button type="button" className="btn-accent btn-sm" disabled={busy}
            onClick={async () => { const r = await actions.sendRequest(user); if (r) set({ status: 'request_sent', requestId: r.request.id }); }}>
            <UserPlus size={16} aria-hidden="true" /> Add Friend
          </button>
        )}
        {rel.status === 'request_sent' && (
          <>
            <span className="inline-flex items-center gap-1.5 text-sm text-muted"><Clock size={15} aria-hidden="true" /> Request Sent</span>
            <button type="button" className="btn-ghost btn-sm" disabled={busy}
              onClick={async () => { if (await actions.cancelRequest(rel.requestId, user.id)) set({ status: 'none' }); }}>Cancel Request</button>
          </>
        )}
        {rel.status === 'request_received' && (
          <button type="button" className="btn-primary btn-sm" disabled={busy}
            onClick={async () => { if (await actions.acceptRequest(rel.requestId, user.id)) set({ status: 'friends' }); }}>Accept Request</button>
        )}
        {rel.status === 'friends' && <span className="inline-flex items-center gap-1.5 text-sm font-medium text-sage-dark"><Check size={16} aria-hidden="true" /> Friends</span>}
      </div>
    </li>
  );
}
