import { configureStore, createSlice } from '@reduxjs/toolkit';

const auth = createSlice({
  name: 'auth',
  initialState: { user: null, status: 'loading' }, // loading | authed | guest
  reducers: {
    setUser: (s, { payload }) => { s.user = payload; s.status = payload ? 'authed' : 'guest'; },
    patchUser: (s, { payload }) => { s.user = { ...s.user, ...payload }; },
    clearUser: (s) => { s.user = null; s.status = 'guest'; },
  },
});

// Only cross-page, real-time counters live in Redux; page data stays in components.
const realtime = createSlice({
  name: 'realtime',
  initialState: { unreadNotifications: 0, unreadMessages: 0, friendsVersion: 0, presence: {} },
  reducers: {
    setUnreadNotifications: (s, { payload }) => { s.unreadNotifications = payload; },
    bumpUnreadNotifications: (s) => { s.unreadNotifications += 1; },
    setUnreadMessages: (s, { payload }) => { s.unreadMessages = payload; },
    bumpFriends: (s) => { s.friendsVersion += 1; },
    presenceUpdated: (s, { payload }) => { s.presence[payload.userId] = { online: payload.online, lastSeen: payload.lastSeen }; },
    resetRealtime: () => ({ unreadNotifications: 0, unreadMessages: 0, friendsVersion: 0, presence: {} }),
  },
});

export const { setUser, patchUser, clearUser } = auth.actions;
export const { setUnreadNotifications, bumpUnreadNotifications, setUnreadMessages, bumpFriends, presenceUpdated, resetRealtime } = realtime.actions;

export const store = configureStore({ reducer: { auth: auth.reducer, realtime: realtime.reducer } });

/** Merge live presence over a user object returned by the API. */
export const withPresence = (user, presence) => (presence[user.id] ? { ...user, ...presence[user.id] } : user);
