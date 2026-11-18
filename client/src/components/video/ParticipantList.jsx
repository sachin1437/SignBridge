import { UserAvatar } from '../common/UserAvatar.jsx';

const LABEL = { ringing: 'Ringing', connecting: 'Connecting', connected: 'In the call', reconnecting: 'Reconnecting', failed: 'Connection lost', declined: 'Declined', missed: 'No answer' };

export function ParticipantList({ me, peers, friendsToInvite, canInvite, onInvite, onClose, max }) {
  const count = 1 + Object.values(peers).filter((p) => ['connecting', 'connected', 'reconnecting'].includes(p.state)).length;
  return (
    <section aria-labelledby="people-title" className="panel w-full max-w-sm p-5">
      <div className="flex items-center justify-between">
        <h2 id="people-title" className="text-lg font-bold">People ({count} of {max})</h2>
        <button type="button" className="btn-ghost btn-sm" onClick={onClose}>Close</button>
      </div>
      <ul className="mt-3 divide-y divide-line">
        <li className="flex items-center gap-3 py-2.5"><UserAvatar user={me} size="sm" /><span className="flex-1 truncate">{me.name} (you)</span></li>
        {Object.entries(peers).map(([id, p]) => (
          <li key={id} className="flex items-center gap-3 py-2.5"><UserAvatar user={p.user} size="sm" /><span className="flex-1 truncate">{p.user?.name}</span><span className="text-sm text-muted">{LABEL[p.state] ?? ''}</span></li>
        ))}
      </ul>
      {canInvite && (
        <>
          <h3 className="mt-5 text-base font-bold">Invite a friend</h3>
          {friendsToInvite.length === 0 ? <p className="mt-2 text-sm text-muted">No online friends to invite right now.</p> : (
            <ul className="mt-2 divide-y divide-line">
              {friendsToInvite.map((f) => (
                <li key={f.id} className="flex items-center gap-3 py-2.5"><UserAvatar user={f} size="sm" /><span className="flex-1 truncate">{f.name}</span><button type="button" className="btn-accent btn-sm" onClick={() => onInvite(f)}>Invite</button></li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
