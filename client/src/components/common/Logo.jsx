import { Link } from 'react-router-dom';

export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#C47B55" />
      <path d="M9 22c0-6 3-11 7-11s7 5 7 11" fill="none" stroke="#172D29" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="10.5" r="2.2" fill="#172D29" />
    </svg>
  );
}

export function Logo({ to = '/', light = false, className = '' }) {
  return (
    <Link to={to} className={`inline-flex items-center gap-2.5 rounded ${className}`} aria-label="SignBridge home">
      <LogoMark />
      <span className={`font-display text-xl font-extrabold tracking-tight ${light ? 'text-paper' : 'text-forest'}`}>SignBridge</span>
    </Link>
  );
}
