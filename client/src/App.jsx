import { Suspense, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { authApi } from './services/api.js';
import { clearUser, setUser } from './store/index.js';
import { SocketProvider } from './context/SocketContext.jsx';
import { CallProvider } from './context/CallContext.jsx';
import { LoadingState } from './components/common/States.jsx';
import AppRoutes from './routes/index.jsx';

export default function App() {
  const dispatch = useDispatch();
  useEffect(() => {
    authApi.me().then((r) => dispatch(setUser(r.user))).catch(() => dispatch(clearUser()));
  }, [dispatch]);

  return (
    <SocketProvider>
      <CallProvider>
        <Suspense fallback={<LoadingState className="min-h-screen" />}><AppRoutes /></Suspense>
      </CallProvider>
    </SocketProvider>
  );
}
