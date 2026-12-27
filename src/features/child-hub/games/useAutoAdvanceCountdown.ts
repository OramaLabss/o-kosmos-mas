import { useEffect, useRef, useState } from 'react';

/**
 * Runs a visible integer countdown (e.g., 5 -> 4 -> 3 -> 2 -> 1 -> 0) while
 * `active` is true, then automatically invokes `onAdvance` when it reaches 0.
 */
export function useAutoAdvanceCountdown(
  active: boolean,
  onAdvance: () => void,
  durationSeconds = 5,
): number | null {
  const [prevActive, setPrevActive] = useState(active);
  const [elapsed, setElapsed] = useState(0);
  const onAdvanceRef = useRef(onAdvance);

  if (active !== prevActive) {
    setPrevActive(active);
    setElapsed(0);
  }

  useEffect(() => {
    onAdvanceRef.current = onAdvance;
  }, [onAdvance]);

  useEffect(() => {
    if (!active) return;

    let ticks = 0;
    let fired = false;
    let advanceTimeoutId: number | undefined;

    const intervalId = window.setInterval(() => {
      ticks += 1;
      setElapsed(ticks);
      if (ticks >= durationSeconds) {
        window.clearInterval(intervalId);
        if (!fired) {
          fired = true;
          advanceTimeoutId = window.setTimeout(() => onAdvanceRef.current(), 0);
        }
      }
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      if (advanceTimeoutId !== undefined) {
        window.clearTimeout(advanceTimeoutId);
      }
    };
  }, [active, durationSeconds]);

  return active ? Math.max(0, durationSeconds - elapsed) : null;
}
