import { useEffect, useState } from 'react';

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/$/, '');

let syncedOffsetMs = 0;
let lastSyncAtMs = 0;
let inflightSync: Promise<number> | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

/**
 * Returns the current timestamp synchronized with the SAKITA backend server clock.
 * Never depends on localStorage and does not reset on page reload or device switch.
 */
export function getSyncedNowMs(): number {
  return Date.now() + syncedOffsetMs;
}

export function getClockOffsetMs(): number {
  return syncedOffsetMs;
}

export async function syncServerClock(force = false): Promise<number> {
  if (!force && lastSyncAtMs > 0 && Date.now() - lastSyncAtMs < 5 * 60 * 1000) {
    return getSyncedNowMs();
  }
  if (inflightSync) return inflightSync;

  inflightSync = (async () => {
    const t0 = Date.now();
    try {
      const resp = await fetch(`${API_BASE}/api/time`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      const t1 = Date.now();
      if (resp.ok) {
        const ct = (resp.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          const data = (await resp.json()) as { serverNowMs?: number };
          if (typeof data.serverNowMs === 'number' && Number.isFinite(data.serverNowMs)) {
            const midpoint = Math.round((t0 + t1) / 2);
            syncedOffsetMs = data.serverNowMs - midpoint;
            lastSyncAtMs = t1;
            notifyListeners();
            return getSyncedNowMs();
          }
        }
      }
    } catch {
      // Static fallback gracefully keeps local clock offset=0
    } finally {
      inflightSync = null;
    }
    return getSyncedNowMs();
  })();

  return inflightSync;
}

/**
 * React hook returning server-synchronized current timestamp (ms) ticking every second.
 */
export function useServerClock(tickMs = 1000): number {
  const [nowMs, setNowMs] = useState<number>(() => getSyncedNowMs());

  useEffect(() => {
    void syncServerClock();

    const onSync = () => setNowMs(getSyncedNowMs());
    listeners.add(onSync);

    const interval = window.setInterval(() => {
      setNowMs(getSyncedNowMs());
    }, tickMs);

    const resyncInterval = window.setInterval(() => {
      void syncServerClock(true);
    }, 5 * 60 * 1000);

    return () => {
      listeners.delete(onSync);
      window.clearInterval(interval);
      window.clearInterval(resyncInterval);
    };
  }, [tickMs]);

  return nowMs;
}
