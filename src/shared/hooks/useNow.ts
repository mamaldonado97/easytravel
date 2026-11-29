import { useEffect, useState } from 'react';

const DEFAULT_REFRESH_MILLISECONDS = 30_000;

/** The current time, refreshed periodically so "next stop" style views stay current. */
export function useNow(refreshMilliseconds = DEFAULT_REFRESH_MILLISECONDS): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, refreshMilliseconds);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [refreshMilliseconds]);
  return now;
}
