import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { LoadingState } from '../components/common/States.jsx';

export function ProtectedRoute() {
  const { status } = useSelector((s) => s.auth);
  const location = useLocation();
  if (status === 'loading') return <LoadingState label="Opening SignBridge…" className="min-h-screen" />;
  if (status === 'guest') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

export function GuestRoute() {
  const { status } = useSelector((s) => s.auth);
  if (status === 'loading') return <LoadingState label="Opening SignBridge…" className="min-h-screen" />;
  if (status === 'authed') return <Navigate to="/app" replace />;
  return <Outlet />;
}
