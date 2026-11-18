import { Link } from 'react-router-dom';
import { MessageSquare, Video, UserX } from 'lucide-react';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { formatLastSeen } from '../../utils/format.js';

export function FriendList({ friends, actions, onRemove, busyId }) {
  return (
    <ul className="panel divide-y divide-line">
      {friends.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-4 px-4 py-4">
          <UserAvatar user={f} size="md" showStatus />
          <div className="min-w-0 flex-1">
            <Link to={`/app/u/${f.username}`} className="block truncate font-semibold hover:underline">{f.name}</Link>
            <p className="truncate text-sm text-muted">@{f.username} · {f.online ? 'Online' : formatLastSeen(f.lastSeen)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost btn-sm" disabled={busyId === f.id} onClick={() => actions.message(f)}><MessageSquare size={16} aria-hidden="true" /> Message</button>
            <button type="button" className="btn-accent btn-sm" disabled={!f.online} title={f.online ? '' : 'Available when they are online'} onClick={() => actions.videoCall(f)}>
              <Video size={16} aria-hidden="true" /> Video call
            </button>
            <button type="button" className="btn-ghost btn-sm" aria-label={`Remove ${f.name} from friends`} onClick={() => onRemove(f)}><UserX size={16} aria-hidden="true" /></button>
          </div>
        </li>
      ))}
    </ul>
  );
}
