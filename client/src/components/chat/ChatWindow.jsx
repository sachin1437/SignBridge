import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import { chatApi, getErrorMessage } from '../../services/api.js';
import { emitAsync } from '../../services/socket.js';
import { useSocket, useSocketEvent } from '../../context/SocketContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { makeId, formatLastSeen } from '../../utils/format.js';
import { setUnreadMessages, withPresence } from '../../store/index.js';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { LoadingState, ErrorState, EmptyState } from '../common/States.jsx';
import { MessageList } from './MessageList.jsx';
import { MessageInput } from './MessageInput.jsx';

export function ChatWindow({ conversationId, onActivity }) {
  const dispatch = useDispatch();
  const me = useSelector((s) => s.auth.user);
  const presence = useSelector((s) => s.realtime.presence);
  const { socket } = useSocket();
  const toast = useToast();
  const actions = useFriendActions();
  const [convo, setConvo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [cursor, setCursor] = useState({ hasMore: false, next: null });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [typing, setTyping] = useState(false);
  const typingTimer = useRef(null);
  const lastTypingEmit = useRef(0);

  const markRead = useCallback(() => {
    chatApi.read(conversationId).then(() => chatApi.unread()).then((r) => dispatch(setUnreadMessages(r.count))).then(() => onActivity?.()).catch(() => {});
  }, [conversationId, dispatch, onActivity]);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [c, m] = await Promise.all([chatApi.get(conversationId), chatApi.messages(conversationId, { limit: 30 })]);
      setConvo(c.conversation); setMessages(m.messages); setCursor({ hasMore: m.hasMore, next: m.nextCursor }); setStatus('ready');
      markRead();
    } catch (err) { setError(getErrorMessage(err)); setStatus('error'); }
  }, [conversationId, markRead]);
  useEffect(() => { load(); }, [load]);

  // Re-sync after the socket reconnects so nothing sent while offline is missed.
  useSocketEvent('connect', useCallback(() => { if (status === 'ready') chatApi.messages(conversationId, { limit: 30 }).then((m) => setMessages((cur) => mergeMessages(cur, m.messages))).catch(() => {}); }, [conversationId, status]));

  useSocketEvent('message:new', useCallback((m) => {
    if (m.conversationId !== conversationId) return;
    setMessages((cur) => mergeMessages(cur, [m]));
    if (m.sender !== me.id) markRead();
    onActivity?.();
  }, [conversationId, me.id, markRead, onActivity]));
  useSocketEvent('message:delivered', useCallback(({ conversationId: cid, messageId }) => {
    if (cid === conversationId) setMessages((cur) => cur.map((m) => (m.id === messageId ? { ...m, delivered: true } : m)));
  }, [conversationId]));
  useSocketEvent('message:read', useCallback(({ conversationId: cid, readerId }) => {
    if (cid !== conversationId || readerId === me.id) return;
    setMessages((cur) => cur.map((m) => (m.sender === me.id && !m.readBy.includes(readerId) ? { ...m, readBy: [...m.readBy, readerId] } : m)));
  }, [conversationId, me.id]));
  useSocketEvent('typing', useCallback(({ conversationId: cid }) => {
    if (cid !== conversationId) return;
    setTyping(true); clearTimeout(typingTimer.current); typingTimer.current = setTimeout(() => setTyping(false), 2500);
  }, [conversationId]));
  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const sendText = useCallback(async (content, clientMsgId = makeId()) => {
    const optimistic = { id: `tmp-${clientMsgId}`, clientMsgId, conversationId, sender: me.id, content, readBy: [me.id], createdAt: new Date().toISOString(), pending: true };
    setMessages((cur) => (cur.some((m) => m.clientMsgId === clientMsgId) ? cur.map((m) => (m.clientMsgId === clientMsgId ? { ...optimistic } : m)) : [...cur, optimistic]));
    try {
      const res = await emitAsync(socket, 'message:send', { conversationId, content, clientMsgId });
      setMessages((cur) => mergeMessages(cur.filter((m) => m.id !== optimistic.id), [res.message]));
      onActivity?.();
    } catch (err) {
      setMessages((cur) => cur.map((m) => (m.id === optimistic.id ? { ...m, pending: false, failed: true } : m)));
      toast.error(err.message);
    }
  }, [socket, conversationId, me.id, toast, onActivity]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const m = await chatApi.messages(conversationId, { before: cursor.next, limit: 30 });
      setMessages((cur) => mergeMessages(m.messages, cur)); setCursor({ hasMore: m.hasMore, next: m.nextCursor });
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setLoadingMore(false); }
  };

  const onTyping = () => {
    if (Date.now() - lastTypingEmit.current < 2000) return;
    lastTypingEmit.current = Date.now();
    socket?.emit('typing', { conversationId });
  };

  if (status === 'loading') return <LoadingState label="Loading conversation…" />;
  if (status === 'error') return <ErrorState message={error} onRetry={load} />;
  const other = withPresence(convo.user, presence);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-3 border-b border-line bg-paper px-4 py-3">
        <Link to="/app/messages" className="-ml-2 flex h-10 w-10 items-center justify-center rounded-md hover:bg-ivory lg:hidden" aria-label="Back to conversations"><ArrowLeft size={20} /></Link>
        <UserAvatar user={other} size="md" showStatus />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{other.name}</p>
          <p className="truncate text-sm text-muted" aria-live="polite">{typing ? 'Typing…' : other.online ? 'Online' : formatLastSeen(other.lastSeen)}</p>
        </div>
        <button type="button" className="btn-accent btn-sm" disabled={!other.online} onClick={() => actions.videoCall(other)}><Video size={16} aria-hidden="true" /> Video call</button>
      </div>
      {messages.length === 0 ? (
        <div className="flex-1"><EmptyState title={`Say hello to ${other.name.split(' ')[0]}`}>Messages you send here are only visible to the two of you.</EmptyState></div>
      ) : (
        <MessageList messages={messages} meId={me.id} otherId={other.id} hasMore={cursor.hasMore} loadingMore={loadingMore} onLoadMore={loadMore} onRetry={(m) => sendText(m.content, m.clientMsgId)} />
      )}
      <MessageInput onSend={sendText} onTyping={onTyping} />
    </div>
  );
}

/** Merge by id and clientMsgId so duplicate events or reconnect re-syncs never show a message twice. */
function mergeMessages(a, b) {
  const map = new Map();
  for (const m of [...a, ...b]) {
    const key = m.clientMsgId && !m.id.startsWith('tmp-') ? `c:${m.clientMsgId}` : m.id.startsWith('tmp-') ? `c:${m.clientMsgId}` : m.id;
    const prev = map.get(key);
    map.set(key, prev ? { ...prev, ...m, delivered: prev.delivered || m.delivered } : m);
  }
  return [...map.values()].sort((x, y) => new Date(x.createdAt) - new Date(y.createdAt) || x.id.localeCompare(y.id));
}
