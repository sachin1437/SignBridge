import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { friendApi, getErrorMessage } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { FriendList } from '../../components/friends/FriendList.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States.jsx';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog.jsx';
import { withPresence } from '../../store/index.js';

export default function Friends() {
  useDocumentTitle('Friends');
  const actions = useFriendActions();
  const { presence, friendsVersion } = useSelector((s) => s.realtime);
  const [friends, setFriends] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [removing, setRemoving] = useState(null);

  const load = useCallback(() => friendApi.list().then((r) => { setFriends(r.friends); setError(''); }).catch((e) => setError(getErrorMessage(e))), []);
  useEffect(() => { load(); }, [load, friendsVersion]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (friends ?? []).map((f) => withPresence(f, presence))
      .filter((f) => !term || f.name.toLowerCase().includes(term) || f.username.includes(term))
      .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name));
  }, [friends, presence, q]);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold">Friends</h1>
      {error && <ErrorState message={error} onRetry={load} />}
      {!error && !friends && <LoadingState />}
      {friends && friends.length === 0 && <EmptyState icon={Users} title="No friends yet" action={<Link to="/app/discover" className="btn-accent">Find people</Link>}>When someone accepts your request, they will appear here.</EmptyState>}
      {friends && friends.length > 0 && (
        <>
          <div className="relative mt-5">
            <label htmlFor="friend-search" className="sr-only">Search your friends</label>
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input id="friend-search" type="search" className="input pl-10" placeholder="Search your friends" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="mt-5">
            {shown.length === 0 ? <EmptyState title="No match">None of your friends match “{q}”.</EmptyState> : <FriendList friends={shown} actions={actions} busyId={actions.busyId} onRemove={setRemoving} />}
          </div>
        </>
      )}
      <ConfirmationDialog open={Boolean(removing)} danger title={`Remove ${removing?.name}?`} confirmLabel="Remove friend" busy={actions.busyId === removing?.id}
        onCancel={() => setRemoving(null)} onConfirm={async () => { await actions.removeFriend(removing.id); setRemoving(null); load(); }}>
        You will no longer be able to message or call each other. You can send a new request later.
      </ConfirmationDialog>
    </div>
  );
}
