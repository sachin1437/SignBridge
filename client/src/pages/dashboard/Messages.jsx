import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { MessageSquare } from 'lucide-react';
import { chatApi, getErrorMessage } from '../../services/api.js';
import { useSocketEvent } from '../../context/SocketContext.jsx';
import { ConversationSidebar } from '../../components/chat/ConversationSidebar.jsx';
import { ChatWindow } from '../../components/chat/ChatWindow.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { withPresence } from '../../store/index.js';
import { Link } from 'react-router-dom';

export default function Messages() {
  useDocumentTitle('Messages');
  const { conversationId } = useParams();
  const me = useSelector((s) => s.auth.user);
  const presence = useSelector((s) => s.realtime.presence);
  const [convos, setConvos] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => chatApi.list().then((r) => { setConvos(r.conversations); setError(''); }).catch((e) => setError(getErrorMessage(e))), []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent('message:new', load);
  useSocketEvent('message:read', load);

  const list = (convos ?? []).map((c) => ({ ...c, user: withPresence(c.user, presence) }));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="sr-only">Messages</h1>
      <div className="panel grid h-[calc(100vh-9rem)] min-h-[420px] overflow-hidden lg:grid-cols-[320px_1fr]">
        <section aria-label="Conversations" className={`min-h-0 overflow-y-auto border-line lg:border-r ${conversationId ? 'hidden lg:block' : ''}`}>
          <h2 className="border-b border-line px-4 py-4 text-lg font-bold">Messages</h2>
          {error && <ErrorState message={error} onRetry={load} />}
          {!error && !convos && <LoadingState />}
          {convos && list.length === 0 && <EmptyState icon={MessageSquare} title="No conversations yet" action={<Link to="/app/friends" className="btn-accent">Choose a friend</Link>}>Open a friend’s profile or the Friends page and press Message.</EmptyState>}
          {list.length > 0 && <ConversationSidebar conversations={list} meId={me.id} />}
        </section>
        <section aria-label="Conversation" className={`min-h-0 ${conversationId ? '' : 'hidden lg:block'}`}>
          {conversationId ? <ChatWindow key={conversationId} conversationId={conversationId} onActivity={load} /> : <EmptyState title="Select a conversation">Pick someone on the left to read or write messages.</EmptyState>}
        </section>
      </div>
    </div>
  );
}
