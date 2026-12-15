import { useEffect, useState } from "react";

/**
 * Milliseconds left until `targetMs`, updated every second; 0 once the
 * target has passed or when there is no target. Stops ticking at 0.
 */
export const useCountdown = (targetMs: number | undefined): number => {
  const [nowMs, setNowMs] = useState(Date.now);
  const msLeft = targetMs === undefined ? 0 : Math.max(0, targetMs - nowMs);
  const running = msLeft > 0;

  useEffect(() => {
    // A new target: read the clock now, the last tick may be long ago.
    setNowMs(Date.now());
    if (!running) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetMs, running]);

  return msLeft;
};
