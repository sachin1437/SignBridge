import { Loader2 } from 'lucide-react';

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
      {Icon && <Icon size={34} className="mb-4 text-terracotta" aria-hidden="true" />}
      <h2 className="text-lg font-bold text-forest">{title}</h2>
      {children && <p className="mt-2 text-[15px] leading-relaxed text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = 'Loading…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-14 text-muted ${className}`}>
      <Loader2 className="animate-spin" size={20} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="mx-auto max-w-md px-4 py-12 text-center">
      <h2 className="text-lg font-bold text-danger">Could not load this</h2>
      <p className="mt-2 text-[15px] text-muted">{message}</p>
      {onRetry && <button type="button" onClick={onRetry} className="btn-ghost mt-5">Try again</button>}
    </div>
  );
}
