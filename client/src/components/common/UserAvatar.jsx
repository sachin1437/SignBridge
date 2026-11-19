import { initials } from '../../utils/format.js';
import { OnlineIndicator } from './OnlineIndicator.jsx';

const SIZES = { sm: 'h-9 w-9 text-xs', md: 'h-11 w-11 text-sm', lg: 'h-16 w-16 text-lg', xl: 'h-28 w-28 text-3xl' };

export function UserAvatar({ user, size = 'md', showStatus = false, className = '' }) {
  const src = user?.profilePicture;
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      {src ? (
        <img src={src} alt="" className={`${SIZES[size]} rounded-full border border-line object-cover`} />
      ) : (
        <span aria-hidden="true" className={`${SIZES[size]} inline-flex items-center justify-center rounded-full bg-sage font-display font-bold text-forest`}>
          {initials(user?.name) || '?'}
        </span>
      )}
      {showStatus && <OnlineIndicator online={user?.online} className="absolute -bottom-0.5 -right-0.5" />}
    </span>
  );
}
