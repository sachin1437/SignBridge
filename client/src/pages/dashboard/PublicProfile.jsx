import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { userApi, getErrorMessage } from '../../services/api.js';
import { UserAvatar } from '../../components/common/UserAvatar.jsx';
import { OnlineIndicator } from '../../components/common/OnlineIndicator.jsx';
import { ErrorState, LoadingState } from '../../components/common/States.jsx';
import { UserCard } from '../../components/friends/UserCard.jsx';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { formatLastSeen } from '../../utils/format.js';
import { withPresence } from '../../store/index.js';

export default function PublicProfile() {
  const { username } = useParams();
  const me = useSelector((s) => s.auth.user);
  const { presence, friendsVersion } = useSelector((s) => s.realtime);
  const actions = useFriendActions();
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  useDocumentTitle(user ? user.name : 'Profile');

  const load = useCallback(() => {
    setUser(null); setError('');
    userApi.profile(username).then((r) => setUser(r.user)).catch((e) => setError(getErrorMessage(e)));
  }, [username]);
  useEffect(() => { load(); }, [load, friendsVersion]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!user) return <LoadingState />;
  const u = withPresence(user, presence);
  const isMe = u.id === me.id;
  const friends = u.relationship?.status === 'friends';

  return (
    <div className="mx-auto max-w-2xl">
      <section className="panel p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <UserAvatar user={u} size="xl" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{u.name}</h1>
            <p className="text-muted">@{u.username}</p>
            <p className="mt-1 text-sm text-muted"><OnlineIndicator online={u.online} withLabel />{!u.online && u.lastSeen ? ` · ${formatLastSeen(u.lastSeen)}` : ''}</p>
          </div>
        </div>
        <p className="mt-6">{u.bio || <span className="text-muted">No bio yet.</span>}</p>
        {!isMe && (
          <div className="mt-6 flex flex-wrap gap-3">
            {friends && (
              <>
                <button type="button" className="btn-ghost" onClick={() => actions.message(u)}>Message</button>
                <button type="button" className="btn-accent" disabled={!u.online} onClick={() => actions.videoCall(u)}>Video call</button>
              </>
            )}
          </div>
        )}
      </section>
      {!isMe && !friends && (
        <ul className="panel mt-4"><UserCard user={u} actions={actions} busy={actions.busyId === u.id} onChange={setUser} /></ul>
      )}
    </div>
  );
}
