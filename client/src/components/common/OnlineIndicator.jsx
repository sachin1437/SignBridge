/** Status is shown as a dot AND as text for screen readers, so colour is never the only signal. */
export function OnlineIndicator({ online, withLabel = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span
        aria-hidden="true"
        className={`h-3 w-3 rounded-full border-2 border-paper ${online ? 'bg-sage-dark' : 'bg-line'}`}
      />
      {withLabel ? <span className="text-sm text-muted">{online ? 'Online' : 'Offline'}</span> : <span className="sr-only">{online ? 'Online' : 'Offline'}</span>}
    </span>
  );
}
