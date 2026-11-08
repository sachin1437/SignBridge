/** Public shape of a user. Never includes email, password hash or internal fields. */
export function publicUser(user, { online = false } = {}) {
  if (!user) return null;
  const showOnline = user.settings?.showOnlineStatus !== false;
  const showLastSeen = user.settings?.showLastSeen !== false;
  return {
    id: String(user._id),
    name: user.name,
    username: user.username,
    profilePicture: user.profilePicture || '',
    bio: user.bio || '',
    online: showOnline ? Boolean(online) : false,
    lastSeen: showLastSeen ? user.lastSeen : null,
    createdAt: user.createdAt,
  };
}

/** Shape returned to the account owner (includes their own email and settings). */
export function privateUser(user) {
  return {
    ...publicUser(user, { online: true }),
    email: user.email,
    settings: {
      showOnlineStatus: user.settings?.showOnlineStatus !== false,
      showLastSeen: user.settings?.showLastSeen !== false,
    },
  };
}

export const pairKey = (a, b) => [String(a), String(b)].sort().join(':');
export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
