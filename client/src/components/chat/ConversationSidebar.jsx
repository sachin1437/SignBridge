import { NavLink } from 'react-router-dom';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { formatRelative } from '../../utils/format.js';

export function ConversationSidebar({ conversations, meId }) {
  return (
    <ul className="divide-y divide-line">
      {conversations.map((c) => {
        const last = c.latestMessage;
        return (
          <li key={c.id}>
            <NavLink to={`/app/messages/${c.id}`} className={({ isActive }) => `flex items-center gap-3 px-4 py-3.5 hover:bg-ivory ${isActive ? 'bg-ivory' : ''}`}>
              <UserAvatar user={c.user} size="md" showStatus />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold">{c.user.name}</span>
                  {last && <span className="shrink-0 text-xs text-muted">{formatRelative(last.createdAt)}</span>}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${c.unreadCount ? 'font-semibold text-forest' : 'text-muted'}`}>
                    {last ? `${last.sender === meId ? 'You: ' : ''}${last.content}` : 'No messages yet'}
                  </span>
                  {c.unreadCount > 0 && <span className="shrink-0 rounded-full bg-terracotta px-1.5 text-xs font-bold text-forest">{c.unreadCount}<span className="sr-only"> unread messages</span></span>}
                </span>
              </span>
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
