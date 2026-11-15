import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Pencil } from 'lucide-react';
import { UserAvatar } from '../../components/common/UserAvatar.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';

export default function Profile() {
  useDocumentTitle('Your profile');
  const user = useSelector((s) => s.auth.user);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-extrabold">Your profile</h1>
      <section className="panel mt-6 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <UserAvatar user={user} size="xl" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-2xl font-bold">{user.name}</p>
            <p className="text-muted">@{user.username}</p>
          </div>
          <Link to="/app/profile/edit" className="btn-primary"><Pencil size={16} aria-hidden="true" /> Edit profile</Link>
        </div>
        <dl className="mt-8 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><dt className="text-sm font-medium text-muted">Bio</dt><dd className="mt-1">{user.bio || <span className="text-muted">You have not written a bio yet.</span>}</dd></div>
          <div><dt className="text-sm font-medium text-muted">Email (only you can see this)</dt><dd className="mt-1 break-all">{user.email}</dd></div>
          <div><dt className="text-sm font-medium text-muted">Member since</dt><dd className="mt-1">{new Date(user.createdAt).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })}</dd></div>
        </dl>
      </section>
    </div>
  );
}
