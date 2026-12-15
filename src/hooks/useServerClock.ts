import { useEffect, useRef, useState } from 'react';

export function useServerClock() {
  const offsetRef = useRef<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [synced, setSynced] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const syncTime = async () => {
      try {
        const before = Date.now();
        const res = await fetch('/api/time', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { serverTimeMs?: number };
        const after = Date.now();
        if (active && typeof data.serverTimeMs === 'number') {
          const rttHalf = (after - before) / 2;
          offsetRef.current = data.serverTimeMs - (after - rttHalf);
          setNowMs(Date.now() + offsetRef.current);
          setSynced(true);
        }
      } catch {
        // Fallback keeps ticking with last known offset
      }
    };

    syncTime();
    const tick = window.setInterval(() => {
      setNowMs(Date.now() + offsetRef.current);
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(tick);
    };
  }, []);

  return { nowMs, synced };
}
