import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Video } from 'lucide-react';
import { callApi, friendApi, getErrorMessage } from '../../services/api.js';
import { useCall } from '../../context/CallContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { UserAvatar } from '../../components/common/UserAvatar.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States.jsx';
import { LoadMore } from '../../components/common/Pagination.jsx';
import { formatDuration, formatRelative } from '../../utils/format.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { withPresence } from '../../store/index.js';

export default function Calls() {
  useDocumentTitle('Calls');
  const me = useSelector((s) => s.auth.user);
  const { presence, friendsVersion } = useSelector((s) => s.realtime);
  const { startCall, phase } = useCall();
  const toast = useToast();
  const navigate = useNavigate();
  const actions = useFriendActions();
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState([]);
  const [history, setHistory] = useState({ calls: null, page: 1, hasMore: false });
  const [error, setError] = useState('');
  const [max, setMax] = useState(4);
  useEffect(() => { callApi.ice().then((r) => setMax(r.maxParticipants)).catch(() => {}); }, []);

  useEffect(() => { friendApi.list().then((r) => setFriends(r.friends)).catch(() => {}); }, [friendsVersion]);
  useEffect(() => { callApi.history({ page: 1, limit: 15 }).then((r) => setHistory({ calls: r.calls, page: 1, hasMore: r.hasMore })).catch((e) => setError(getErrorMessage(e))); }, []);
  const online = useMemo(() => friends.map((f) => withPresence(f, presence)).filter((f) => f.online), [friends, presence]);

  const toggle = (f) => setSelected((cur) => (cur.includes(f.id) ? cur.filter((id) => id !== f.id) : cur.length >= max - 1 ? (toast.error(`Group calls support up to ${max} people including you.`), cur) : [...cur, f.id]));
  const startGroup = async () => {
    if (!['idle', 'ended'].includes(phase)) return toast.error('Finish your current call first.');
    navigate('/app/call');
    await startCall(online.filter((f) => selected.includes(f.id)), 'group');
  };
  const more = async () => { const r = await callApi.history({ page: history.page + 1, limit: 15 }).catch(() => null); if (r) setHistory((h) => ({ calls: [...h.calls, ...r.calls], page: h.page + 1, hasMore: r.hasMore })); };

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-extrabold">Calls</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel" aria-labelledby="start-title">
          <h2 id="start-title" className="border-b border-line px-5 py-4 text-lg font-bold">Start a call</h2>
          {online.length === 0 ? <EmptyState title="No friends online">You can call a friend when they are online.</EmptyState> : (
            <>
              <ul className="divide-y divide-line">
                {online.map((f) => (
                  <li key={f.id} className="flex items-center gap-3 px-5 py-3">
                    <label className="flex flex-1 cursor-pointer items-center gap-3">
                      <input type="checkbox" className="h-5 w-5 accent-forest" checked={selected.includes(f.id)} onChange={() => toggle(f)} />
                      <UserAvatar user={f} size="sm" showStatus /><span className="truncate">{f.name}</span>
                    </label>
                    <button type="button" className="btn-accent btn-sm" onClick={() => actions.videoCall(f)}><Video size={15} aria-hidden="true" /> Call</button>
                  </li>
                ))}
              </ul>
              <div className="border-t border-line p-4">
                <button type="button" className="btn-primary w-full" disabled={selected.length === 0} onClick={startGroup}>Start group call{selected.length ? ` with ${selected.length}` : ''}</button>
                <p className="mt-2 text-sm text-muted">Tick friends, then start. Group calls are limited to {max} people so everyone’s video stays clear.</p>
              </div>
            </>
          )}
        </section>

        <section className="panel" aria-labelledby="history-title">
          <h2 id="history-title" className="border-b border-line px-5 py-4 text-lg font-bold">History</h2>
          {error && <ErrorState message={error} />}
          {!error && !history.calls && <LoadingState />}
          {history.calls?.length === 0 && <EmptyState icon={Phone} title="No calls yet">Your calls will be listed here.</EmptyState>}
          {history.calls?.length > 0 && (
            <ul className="divide-y divide-line">
              {history.calls.map((c) => {
                const other = c.direction === 'outgoing' ? c.participants.find((p) => p.user?.id !== me.id)?.user : c.caller;
                const missed = c.direction === 'incoming' && ['missed', 'cancelled'].includes(c.status);
                const Icon = missed ? PhoneMissed : c.direction === 'outgoing' ? PhoneOutgoing : PhoneIncoming;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                    <Icon size={18} aria-hidden="true" className={missed ? 'text-danger' : 'text-muted'} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{c.callType === 'group' ? `Group call (${c.participants.length})` : other?.name ?? 'Call'}</span>
                      <span className="block text-sm text-muted">{c.direction === 'outgoing' ? 'Outgoing' : 'Incoming'} · {missed ? 'Missed' : c.status} · {formatRelative(c.createdAt)} {formatDuration(c.startedAt, c.endedAt)}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <LoadMore hasMore={history.hasMore} onClick={more} />
        </section>
      </div>
    </div>
  );
}
