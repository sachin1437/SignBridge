import { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { api, chatApi, notificationApi, setSessionExpiredHandler } from '../services/api.js';
import { connectSocket, disconnectSocket } from '../services/socket.js';
import { bumpFriends, bumpUnreadNotifications, clearUser, presenceUpdated, resetRealtime, setUnreadMessages, setUnreadNotifications } from '../store/index.js';
import { useToast } from './ToastContext.jsx';

const SocketContext = createContext({ socket: null, connected: false });
export const useSocket = () => useContext(SocketContext);

/** Subscribe a component to a socket event with automatic cleanup. */
export function useSocketEvent(event, handler) {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return undefined;
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [socket, event, handler]);
}

export function SocketProvider({ children }) {
  const dispatch = useDispatch();
  const toast = useToast();
  const userId = useSelector((s) => s.auth.user?.id);
  const [state, setState] = useState({ socket: null, connected: false });

  useEffect(() => {
    setSessionExpiredHandler(() => { dispatch(clearUser()); });
  }, [dispatch]);

  useEffect(() => {
    if (!userId) return undefined;
    const socket = connectSocket();
    const refreshCounters = () => {
      notificationApi.list({ page: 1, limit: 1 }).then((r) => dispatch(setUnreadNotifications(r.unread))).catch(() => {});
      chatApi.unread().then((r) => dispatch(setUnreadMessages(r.count))).catch(() => {});
    };
    const onConnect = () => { setState({ socket, connected: true }); refreshCounters(); };
    const onDisconnect = () => setState({ socket, connected: false });
    const onConnectError = async (err) => {
      if (['TOKEN_EXPIRED', 'UNAUTHENTICATED'].includes(err?.data?.code)) {
        try { await api.post('/auth/refresh'); socket.connect(); } catch { dispatch(clearUser()); }
      }
    };
    const onPresence = (p) => dispatch(presenceUpdated(p));
    const onNotification = (n) => { dispatch(bumpUnreadNotifications()); toast.toast(n.message); };
    const onNotificationRead = () => notificationApi.list({ page: 1, limit: 1 }).then((r) => dispatch(setUnreadNotifications(r.unread))).catch(() => {});
    const onMessage = () => chatApi.unread().then((r) => dispatch(setUnreadMessages(r.count))).catch(() => {});
    const onFriendChange = () => dispatch(bumpFriends());

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('presence:update', onPresence);
    socket.on('notification:new', onNotification);
    socket.on('notification:read', onNotificationRead);
    socket.on('message:new', onMessage);
    socket.on('message:read', onMessage);
    ['friend:request', 'friend:accepted', 'friend:rejected', 'friend:cancelled', 'friend:removed'].forEach((e) => socket.on(e, onFriendChange));
    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect); socket.off('disconnect', onDisconnect); socket.off('connect_error', onConnectError);
      socket.off('presence:update', onPresence); socket.off('notification:new', onNotification); socket.off('notification:read', onNotificationRead);
      socket.off('message:new', onMessage); socket.off('message:read', onMessage);
      ['friend:request', 'friend:accepted', 'friend:rejected', 'friend:cancelled', 'friend:removed'].forEach((e) => socket.off(e, onFriendChange));
      disconnectSocket();
      setState({ socket: null, connected: false });
      dispatch(resetRealtime());
    };
  }, [userId, dispatch, toast]);

  return <SocketContext.Provider value={state}>{children}</SocketContext.Provider>;
}
