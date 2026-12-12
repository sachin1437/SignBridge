import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell } from 'lucide-react';
import { notificationApi } from '../../services/api.js';
import { setUnreadNotifications } from '../../store/index.js';
import { formatRelative } from '../../utils/format.js';

export function NotificationBell() {
  const dispatch = useDispatch();
  const unread = useSelector((s) => s.realtime.unreadNotifications);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef(null);

  const load = useCallback(() => notificationApi.list({ page: 1, limit: 6 }).then((r) => { setItems(r.items); dispatch(setUnreadNotifications(r.unread)); }).catch(() => {}), [dispatch]);
  useEffect(() => { if (open) load(); }, [open, unread, load]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const markAll = async () => { await notificationApi.readAll(); dispatch(setUnreadNotifications(0)); load(); };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="true" aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} className="relative flex h-11 w-11 items-center justify-center rounded-md hover:bg-paper">
        <Bell size={21} aria-hidden="true" />
        {unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-terracotta px-1 text-[11px] font-bold text-forest">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="panel absolute right-0 top-12 z-40 w-[min(92vw,360px)] shadow-sm">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-base font-bold">Notifications</h2>
            {unread > 0 && <button type="button" onClick={markAll} className="text-sm font-medium text-terracotta-dark underline">Mark all as read</button>}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">Nothing new right now.</li>}
            {items.map((n) => (
              <li key={n.id} className={`border-b border-line/70 px-4 py-3 text-sm last:border-0 ${n.isRead ? '' : 'bg-ivory'}`}>
                <p>{!n.isRead && <span className="sr-only">Unread: </span>}{n.message}</p>
                <p className="mt-1 text-xs text-muted">{formatRelative(n.createdAt)}</p>
              </li>
            ))}
          </ul>
          <Link to="/app/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-semibold hover:bg-ivory">See all notifications</Link>
        </div>
      )}
    </div>
  );
}
