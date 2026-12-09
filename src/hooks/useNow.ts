import { useEffect, useState } from "react";

/**
 * Current time in ms, refreshed every `intervalMs`.
 * Use it for values derived from the clock (lock status, cooldowns) so they
 * update on their own instead of staying frozen until the next re-render.
 */
export const useNow = (intervalMs = 1000) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
};
