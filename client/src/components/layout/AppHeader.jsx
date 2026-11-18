import { Menu } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { NotificationBell } from '../notifications/NotificationBell.jsx';
import { UserAvatar } from '../common/UserAvatar.jsx';
import { useSocket } from '../../context/SocketContext.jsx';

export function AppHeader({ onMenu }) {
  const user = useSelector((s) => s.auth.user);
  const { connected } = useSocket();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-ivory/95 px-4 backdrop-blur-sm sm:px-8">
      <button type="button" onClick={onMenu} aria-label="Open navigation menu" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-md hover:bg-paper lg:hidden"><Menu size={22} /></button>
      <div className="flex-1" />
      {!connected && <span role="status" className="rounded-full border border-terracotta px-3 py-1 text-sm text-forest">Reconnecting…</span>}
      <NotificationBell />
      <Link to="/app/profile" className="flex items-center gap-2 rounded-md p-1 hover:bg-paper" aria-label="Your profile">
        <UserAvatar user={user} size="sm" />
        <span className="hidden text-sm font-medium sm:inline">@{user?.username}</span>
      </Link>
    </header>
  );
}
