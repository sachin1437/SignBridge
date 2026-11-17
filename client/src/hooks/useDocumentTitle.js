import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — SignBridge` : 'SignBridge — Communication Beyond Words';
  }, [title]);
}
