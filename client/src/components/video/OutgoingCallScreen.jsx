import { UserAvatar } from '../common/UserAvatar.jsx';
import { useRingtone } from '../../hooks/useRingtone.js';

export function OutgoingCallScreen({ peers, onCancel }) {
  const users = Object.values(peers).map((p) => p.user).filter(Boolean);
  useRingtone(true);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-12 text-center">
      <div className="flex -space-x-3">{users.map((u) => <UserAvatar key={u.id} user={u} size="xl" className="ring-pulse rounded-full" />)}</div>
      <div role="status">
        <h2 className="text-xl font-bold">Calling {users.map((u) => u.name).join(', ')}…</h2>
        <p className="mt-1 text-muted">Waiting for them to answer.</p>
      </div>
      <button type="button" className="btn-danger" onClick={onCancel}>Cancel call</button>
    </div>
  );
}
