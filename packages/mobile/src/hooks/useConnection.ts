import { useState, useEffect, useCallback } from 'react';

type ConnectionState = 'connected' | 'connecting' | 'disconnected' | 'error';

/**
 * Monitors server connectivity via periodic health checks.
 */
export function useConnection(serverUrl: string, checkIntervalMs = 10000) {
  const [state, setState] = useState<ConnectionState>(
    serverUrl ? 'connecting' : 'disconnected',
  );
  const [latency, setLatency] = useState<number | null>(null);

  const checkConnection = useCallback(async () => {
    if (!serverUrl) {
      setState('disconnected');
      return;
    }

    try {
      const start = performance.now();
      const res = await fetch(`${serverUrl}/api/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      const elapsed = Math.round(performance.now() - start);

      if (res.ok) {
        setState('connected');
        setLatency(elapsed);
      } else {
        setState('error');
      }
    } catch {
      setState('error');
    }
  }, [serverUrl]);

  useEffect(() => {
    if (!serverUrl) {
      setState('disconnected');
      return;
    }

    checkConnection();
    const timer = setInterval(checkConnection, checkIntervalMs);
    return () => clearInterval(timer);
  }, [serverUrl, checkIntervalMs, checkConnection]);

  return { state, latency, checkConnection };
}
