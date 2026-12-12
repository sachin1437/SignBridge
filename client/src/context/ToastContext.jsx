import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((message, { type = 'info', duration = 5000 } = {}) => {
    const id = ++idRef.current;
    setToasts((t) => [...t.slice(-3), { id, message, type }]);
    if (duration) setTimeout(() => dismiss(id), duration);
  }, [dismiss]);
  const api = useMemo(() => ({
    toast,
    success: (m) => toast(m, { type: 'success' }),
    error: (m) => toast(m, { type: 'error', duration: 8000 }),
  }), [toast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {/* aria-live so screen readers announce new messages */}
      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-sm ${
            t.type === 'error' ? 'border-danger bg-paper text-danger' : t.type === 'success' ? 'border-sage-dark bg-paper text-forest' : 'border-line bg-paper text-forest'}`}>
            <span className="flex-1">{t.type === 'error' ? 'Problem: ' : t.type === 'success' ? 'Done: ' : ''}{t.message}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss message" className="-m-1 rounded p-1 text-muted hover:text-forest"><X size={16} /></button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
