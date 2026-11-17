import { useEffect, useState } from 'react';

/** Seconds remaining until `until` (ISO string or Date). Ticks once a second. */
export function useCooldown(until) {
  const calc = () => Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 1000));
  const [left, setLeft] = useState(until ? calc() : 0);
  useEffect(() => {
    if (!until) { setLeft(0); return undefined; }
    setLeft(calc());
    const t = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(t);
  }, [until]); // eslint-disable-line react-hooks/exhaustive-deps
  return left;
}
