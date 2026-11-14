import { formatLastSeen, formatDuration, initials } from './format.js';

const now = new Date('2026-01-10T12:00:00Z');
test('formats last seen at several scales', () => {
  expect(formatLastSeen('2026-01-10T11:59:40Z', now)).toBe('Last seen just now');
  expect(formatLastSeen('2026-01-10T11:30:00Z', now)).toBe('Last seen 30 min ago');
  expect(formatLastSeen('2026-01-10T09:00:00Z', now)).toBe('Last seen 3 hr ago');
  expect(formatLastSeen(null, now)).toBe('Last seen hidden');
});
test('duration and initials', () => {
  expect(formatDuration('2026-01-10T12:00:00Z', '2026-01-10T12:02:05Z')).toBe('2m 05s');
  expect(initials('asha rao kumar')).toBe('AR');
});
