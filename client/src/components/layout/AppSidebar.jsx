import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Bell, Home, Phone, MessageSquare, Search, Settings, User, UserCheck, Users } from 'lucide-react';
import { Logo } from '../common/Logo.jsx';

function Badge({ count }) {
  if (!count) return null;
  return (
    <span className="ml-auto inline-flex min-w-[22px] items-center justify-center rounded-full bg-terracotta px-1.5 text-xs font-bold text-forest">
      {count > 99 ? '99+' : count}<span className="sr-only"> unread</span>
    </span>
  );
}

export function AppSidebar({ onNavigate }) {
  const { unreadNotifications, unreadMessages } = useSelector((s) => s.realtime);
  const items = [
    { to: '/app', label: 'Dashboard', icon: Home, end: true },
    { to: '/app/discover', label: 'Discover People', icon: Search },
    { to: '/app/friends', label: 'Friends', icon: Users },
    { to: '/app/requests', label: 'Friend Requests', icon: UserCheck },
    { to: '/app/messages', label: 'Messages', icon: MessageSquare, badge: unreadMessages },
    { to: '/app/calls', label: 'Calls', icon: Phone },
    { to: '/app/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { to: '/app/profile', label: 'Profile', icon: User },
    { to: '/app/settings', label: 'Settings', icon: Settings },
  ];
  return (
    <nav aria-label="Main" className="flex h-full flex-col bg-forest px-3 py-5 text-paper">
      <div className="px-3 pb-6"><Logo to="/app" light /></div>
      <ul className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
        {items.map(({ to, label, icon: Icon, end, badge }) => (
          <li key={to}>
            <NavLink
              to={to} end={end} onClick={onNavigate}
              className={({ isActive }) => `flex min-h-[44px] items-center gap-3 rounded-md px-3 text-[15px] font-medium transition-colors ${
                isActive ? 'bg-paper text-forest' : 'text-paper/80 hover:bg-forest-700 hover:text-paper'}`}
            >
              <Icon size={19} aria-hidden="true" />
              <span>{label}</span>
              <Badge count={badge} />
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="px-3 pt-4 text-xs leading-relaxed text-paper/60">Communication Beyond Words.</p>
    </nav>
  );
}
