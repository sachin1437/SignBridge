import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Phone, Search, Users } from 'lucide-react';
import { callApi, friendApi } from '../../services/api.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { UserAvatar } from '../../components/common/UserAvatar.jsx';
import { withPresence } from '../../store/index.js';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { formatRelative } from '../../utils/format.js';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const me = useSelector((s) => s.auth.user);
  const { presence, friendsVersion, unreadMessages } = useSelector((s) => s.realtime);
  const actions = useFriendActions();
  const [friends, setFriends] = useState(null);
  const [requests, setRequests] = useState(0);
  const [calls, setCalls] = useState([]);

  useEffect(() => {
    friendApi.list().then((r) => setFriends(r.friends)).catch(() => setFriends([]));
    friendApi.received({ limit: 1 }).then((r) => setRequests(r.total)).catch(() => {});
    callApi.history({ limit: 4 }).then((r) => setCalls(r.calls)).catch(() => {});
  }, [friendsVersion]);

  const online = (friends ?? []).map((f) => withPresence(f, presence)).filter((f) => f.online);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-3xl font-extrabold">Hello, {me.name.split(' ')[0]}.</h1>
      <p className="mt-1 text-muted">{online.length ? `${online.length} of your friends ${online.length === 1 ? 'is' : 'are'} online.` : 'None of your friends are online right now.'}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="online-title" className="panel">
          <h2 id="online-title" className="border-b border-line px-5 py-4 text-lg font-bold">Online now</h2>
          {friends && friends.length === 0 && (
            <div className="px-5 py-10 text-center"><p className="text-muted">You have no friends yet.</p><Link to="/app/discover" className="btn-accent mt-4"><Search size={16} aria-hidden="true" /> Find people</Link></div>
          )}
          {friends && friends.length > 0 && online.length === 0 && <p className="px-5 py-10 text-center text-muted">Nobody is online. You can still send a message.</p>}
          <ul className="divide-y divide-line">
            {online.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-5 py-3.5">
                <UserAvatar user={f} showStatus /><span className="flex-1 truncate font-medium">{f.name}</span>
                <button type="button" className="btn-ghost btn-sm" onClick={() => actions.message(f)}>Message</button>
                <button type="button" className="btn-accent btn-sm" onClick={() => actions.videoCall(f)}>Video call</button>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="panel divide-y divide-line" aria-label="Summary">
            <Link to="/app/requests" className="flex items-center justify-between px-5 py-4 hover:bg-ivory"><span className="flex items-center gap-3"><Users size={18} aria-hidden="true" /> Friend requests</span><strong>{requests}</strong></Link>
            <Link to="/app/messages" className="flex items-center justify-between px-5 py-4 hover:bg-ivory"><span className="flex items-center gap-3"><Search size={18} aria-hidden="true" /> Unread messages</span><strong>{unreadMessages}</strong></Link>
          </section>
          <section aria-labelledby="recent-title" className="panel">
            <h2 id="recent-title" className="border-b border-line px-5 py-4 text-lg font-bold">Recent calls</h2>
            {calls.length === 0 ? <p className="px-5 py-8 text-center text-sm text-muted">No calls yet.</p> : (
              <ul className="divide-y divide-line">
                {calls.map((c) => {
                  const other = c.direction === 'outgoing' ? c.participants.find((p) => p.user?.id !== me.id)?.user : c.caller;
                  return <li key={c.id} className="flex items-center gap-3 px-5 py-3 text-sm"><Phone size={16} aria-hidden="true" /><span className="flex-1 truncate">{c.callType === 'group' ? 'Group call' : other?.name ?? 'Call'}</span><span className="text-muted">{c.status} · {formatRelative(c.createdAt)}</span></li>;
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
