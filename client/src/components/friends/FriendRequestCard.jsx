import { Link } from 'react-router-dom';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { formatRelative } from '../../utils/format.js';

export function FriendRequestCard({ request, direction, busy, onAccept, onReject, onCancel }) {
  const { user } = request;
  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-line px-4 py-4 last:border-0">
      <UserAvatar user={user} size="md" />
      <div className="min-w-0 flex-1">
        <Link to={`/app/u/${user.username}`} className="block truncate font-semibold hover:underline">{user.name}</Link>
        <p className="truncate text-sm text-muted">@{user.username} · {formatRelative(request.createdAt)}</p>
      </div>
      <div className="flex gap-2">
        {direction === 'received' ? (
          <>
            <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => onAccept(request)}>Accept</button>
            <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={() => onReject(request)}>Decline</button>
          </>
        ) : (
          <button type="button" className="btn-ghost btn-sm" disabled={busy} onClick={() => onCancel(request)}>Cancel Request</button>
        )}
      </div>
    </li>
  );
}
