import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { UserCheck } from 'lucide-react';
import { friendApi, getErrorMessage } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { FriendRequestCard } from '../../components/friends/FriendRequestCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States.jsx';

export default function FriendRequests() {
  useDocumentTitle('Friend Requests');
  const actions = useFriendActions();
  const friendsVersion = useSelector((s) => s.realtime.friendsVersion);
  const [tab, setTab] = useState('received');
  const [data, setData] = useState({ received: null, sent: null });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [received, sent] = await Promise.all([friendApi.received({ limit: 50 }), friendApi.sent({ limit: 50 })]);
      setData({ received: received.items, sent: sent.items }); setError('');
    } catch (e) { setError(getErrorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load, friendsVersion]);

  const act = (fn) => async (req) => { if (await fn(req.id)) load(); };
  const list = data[tab];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold">Friend Requests</h1>
      <div role="tablist" aria-label="Request direction" className="mt-5 flex gap-2">
        {['received', 'sent'].map((t) => (
          <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="requests-panel" type="button" onClick={() => setTab(t)}
            className={`btn btn-sm ${tab === t ? 'bg-forest text-paper' : 'border border-line bg-paper'}`}>
            {t === 'received' ? 'Received' : 'Sent'}{data[t] ? ` (${data[t].length})` : ''}
          </button>
        ))}
      </div>
      <div id="requests-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-5">
        {error && <ErrorState message={error} onRetry={load} />}
        {!error && !list && <LoadingState />}
        {list && list.length === 0 && <EmptyState icon={UserCheck} title={tab === 'received' ? 'No requests waiting' : 'No pending requests'}>{tab === 'received' ? 'When someone asks to be your friend, you will see it here.' : 'Requests you send stay here until the other person answers.'}</EmptyState>}
        {list && list.length > 0 && (
          <ul className="panel">
            {list.map((r) => <FriendRequestCard key={r.id} request={r} direction={tab} busy={actions.busyId === r.id}
              onAccept={act(actions.acceptRequest)} onReject={act(actions.rejectRequest)} onCancel={act(actions.cancelRequest)} />)}
          </ul>
        )}
      </div>
    </div>
  );
}
