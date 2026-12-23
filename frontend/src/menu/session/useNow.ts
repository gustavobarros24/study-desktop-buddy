import { useCallback, useSyncExternalStore } from 'react';

export function useNow(intervalMs: number): number {
  const subscribe = useCallback(
    (notify: () => void) => {
      const timer = window.setInterval(notify, intervalMs);
      return () => window.clearInterval(timer);
    },
    [intervalMs],
  );
  return useSyncExternalStore(subscribe, () => Math.ceil(Date.now() / intervalMs) * intervalMs);
}
