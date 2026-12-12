import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { userApi, getErrorMessage } from '../../services/api.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useFriendActions } from '../../hooks/useFriendActions.js';
import { UserCard } from '../../components/friends/UserCard.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States.jsx';
import { LoadMore } from '../../components/common/Pagination.jsx';
import { useSelector } from 'react-redux';
import { withPresence } from '../../store/index.js';

export default function Discover() {
  useDocumentTitle('Discover People');
  const actions = useFriendActions();
  const presence = useSelector((s) => s.realtime.presence);
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query.trim().toLowerCase(), 350);
  const [state, setState] = useState({ users: [], page: 1, hasMore: false, status: 'idle', error: '' });

  useEffect(() => {
    if (!debounced) { setState({ users: [], page: 1, hasMore: false, status: 'idle', error: '' }); return undefined; }
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading', error: '' }));
    userApi.search({ q: debounced, page: 1 })
      .then((r) => !cancelled && setState({ users: r.users, page: 1, hasMore: r.hasMore, status: 'done', error: '' }))
      .catch((e) => !cancelled && setState((s) => ({ ...s, status: 'error', error: getErrorMessage(e) })));
    return () => { cancelled = true; }; // ignore out-of-order responses
  }, [debounced]);

  const more = async () => {
    const r = await userApi.search({ q: debounced, page: state.page + 1 }).catch(() => null);
    if (r) setState((s) => ({ ...s, users: [...s.users, ...r.users], page: s.page + 1, hasMore: r.hasMore }));
  };
  const update = (u) => setState((s) => ({ ...s, users: s.users.map((x) => (x.id === u.id ? u : x)) }));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-extrabold">Discover People</h1>
      <p className="mt-1 text-muted">Search by username to find friends.</p>
      <div className="relative mt-6">
        <label htmlFor="user-search" className="sr-only">Search by username</label>
        <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input id="user-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by username" autoComplete="off" autoCapitalize="none" maxLength={20} className="input pl-10" />
      </div>
      <div className="mt-5" aria-live="polite">
        {state.status === 'loading' && <LoadingState label="Searching…" />}
        {state.status === 'error' && <ErrorState message={state.error} />}
        {state.status === 'idle' && <EmptyState icon={Search} title="Find someone to talk to">Type at least one letter of their username.</EmptyState>}
        {state.status === 'done' && state.users.length === 0 && <EmptyState title="No one found">Nobody has a username starting with “{debounced}”. Check the spelling and try again.</EmptyState>}
        {state.status === 'done' && state.users.length > 0 && (
          <>
            <p className="sr-only">{state.users.length} results</p>
            <ul className="panel">{state.users.map((u) => <UserCard key={u.id} user={withPresence(u, presence)} actions={actions} busy={actions.busyId === u.id} onChange={update} />)}</ul>
            <LoadMore hasMore={state.hasMore} onClick={more} />
          </>
        )}
      </div>
    </div>
  );
}
