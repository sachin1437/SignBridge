import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Bell } from 'lucide-react';
import { notificationApi, getErrorMessage } from '../../services/api.js';
import { setUnreadNotifications } from '../../store/index.js';
import { useSocketEvent } from '../../context/SocketContext.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States.jsx';
import { LoadMore } from '../../components/common/Pagination.jsx';
import { UserAvatar } from '../../components/common/UserAvatar.jsx';
import { formatRelative } from '../../utils/format.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

const DEST = { friend_request: '/app/requests', friend_accepted: '/app/friends', incoming_call: '/app/calls', missed_call: '/app/calls', group_call_invite: '/app/calls', account_activity: '/app/settings' };

export default function Notifications() {
  useDocumentTitle('Notifications');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [state, setState] = useState({ items: null, page: 1, hasMore: false, unread: 0 });
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { const r = await notificationApi.list({ page: 1, limit: 20 }); setState({ items: r.items, page: 1, hasMore: r.hasMore, unread: r.unread }); dispatch(setUnreadNotifications(r.unread)); setError(''); }
    catch (e) { setError(getErrorMessage(e)); }
  }, [dispatch]);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('notification:new', load);

  const more = async () => {
    const r = await notificationApi.list({ page: state.page + 1, limit: 20 }).catch(() => null);
    if (r) setState((s) => ({ ...s, items: [...s.items, ...r.items], page: s.page + 1, hasMore: r.hasMore }));
  };
  const open = async (n) => {
    if (!n.isRead) {
      const r = await notificationApi.read(n.id).catch(() => null);
      setState((s) => ({ ...s, items: s.items.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)) }));
      if (r) dispatch(setUnreadNotifications(r.unread));
    }
    navigate(DEST[n.type] ?? '/app');
  };
  const readAll = async () => { await notificationApi.readAll(); load(); };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">Notifications</h1>
        {state.unread > 0 && <button type="button" className="btn-ghost btn-sm" onClick={readAll}>Mark all as read</button>}
      </div>
      <div className="mt-6">
        {error && <ErrorState message={error} onRetry={load} />}
        {!error && !state.items && <LoadingState />}
        {state.items?.length === 0 && <EmptyState icon={Bell} title="You are all caught up">Friend requests, calls and account updates will show up here.</EmptyState>}
        {state.items?.length > 0 && (
          <ul className="panel divide-y divide-line">
            {state.items.map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => open(n)} className={`flex w-full items-center gap-4 px-4 py-4 text-left hover:bg-ivory ${n.isRead ? '' : 'bg-ivory/70'}`}>
                  {n.sender ? <UserAvatar user={n.sender} size="md" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-sage"><Bell size={18} aria-hidden="true" /></span>}
                  <span className="flex-1">
                    <span className={`block ${n.isRead ? '' : 'font-semibold'}`}>{!n.isRead && <span className="sr-only">Unread: </span>}{n.message}</span>
                    <span className="mt-0.5 block text-sm text-muted">{formatRelative(n.createdAt)}</span>
                  </span>
                  {!n.isRead && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-terracotta" />}
                </button>
              </li>
            ))}
          </ul>
        )}
        <LoadMore hasMore={state.hasMore} onClick={more} />
      </div>
    </div>
  );
}
