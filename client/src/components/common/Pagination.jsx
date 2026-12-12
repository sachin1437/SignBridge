export function LoadMore({ hasMore, loading, onClick }) {
  if (!hasMore) return null;
  return (
    <div className="flex justify-center py-4">
      <button type="button" className="btn-ghost" onClick={onClick} disabled={loading}>{loading ? 'Loading…' : 'Show more'}</button>
    </div>
  );
}
