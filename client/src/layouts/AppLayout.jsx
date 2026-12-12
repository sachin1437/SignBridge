import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { AppSidebar } from '../components/layout/AppSidebar.jsx';
import { AppHeader } from '../components/layout/AppHeader.jsx';
import { LoadingState } from '../components/common/States.jsx';
import { IncomingCallModal } from '../components/video/IncomingCallModal.jsx';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-screen lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-md focus:bg-paper focus:px-4 focus:py-2">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"><AppSidebar /></aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-forest/50" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw]">
            <AppSidebar onNavigate={() => setOpen(false)} />
            <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation menu" className="absolute right-2 top-3 flex h-11 w-11 items-center justify-center text-paper"><X size={22} /></button>
          </div>
        </div>
      )}
      <AppHeader onMenu={() => setOpen(true)} />
      <main id="main" tabIndex={-1} className="px-4 pb-16 pt-8 outline-none sm:px-8">
        <Suspense fallback={<LoadingState />}><Outlet /></Suspense>
      </main>
      <IncomingCallModal />
    </div>
  );
}
