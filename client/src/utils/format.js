export function formatLastSeen(date, now = new Date()) {
  if (!date) return 'Last seen hidden';
  const diff = Math.max(0, now - new Date(date));
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Last seen just now';
  if (min < 60) return `Last seen ${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `Last seen ${hr} hr ago`;
  const days = Math.floor(hr / 24);
  if (days < 7) return `Last seen ${days} day${days === 1 ? '' : 's'} ago`;
  return `Last seen ${new Date(date).toLocaleDateString()}`;
}
export const formatTime = (date) => new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export function formatRelative(date, now = new Date()) {
  const diff = now - new Date(date);
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return `${min} min ago`;
  if (min < 1440) return `${Math.floor(min / 60)} hr ago`;
  return new Date(date).toLocaleDateString([], { day: 'numeric', month: 'short' });
}
export function formatDuration(start, end) {
  if (!start || !end) return '';
  const s = Math.max(0, Math.round((new Date(end) - new Date(start)) / 1000));
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}
export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');
export function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
