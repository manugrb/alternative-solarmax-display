import { useEffect, useRef } from 'react';

export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://192.168.179.20:3001';

export async function getJson(path, signal) {
  const response = await fetch(API_BASE_URL + path, { signal, cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`${path} responded with ${response.status}`);
  }
  return response.json();
}

/**
 * Runs `task(signal)` immediately and then again `intervalMs` after each run finishes.
 * - Requests never overlap (the next run is scheduled only after the previous one settled).
 * - Polling pauses while the tab is hidden and resumes immediately when it becomes visible.
 * - Changing `task` (e.g. via useCallback deps) aborts the in-flight request and restarts.
 */
export function usePolling(task, intervalMs) {
  const taskRef = useRef(task);
  taskRef.current = task;

  useEffect(() => {
    let timer = null;
    let controller = null;

    const run = async () => {
      clearTimeout(timer);
      controller?.abort();
      if (document.hidden) return;

      const current = new AbortController();
      controller = current;
      try {
        await taskRef.current(current.signal);
      } catch (error) {
        if (error.name !== 'AbortError') console.warn(error);
      }
      if (controller === current && !current.signal.aborted) {
        timer = setTimeout(run, intervalMs);
      }
    };

    run();
    document.addEventListener('visibilitychange', run);

    return () => {
      document.removeEventListener('visibilitychange', run);
      clearTimeout(timer);
      controller?.abort();
    };
  }, [task, intervalMs]);
}
