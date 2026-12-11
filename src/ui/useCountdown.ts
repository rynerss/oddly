import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { tick as tickHaptic, timeUp } from '@/platform/haptics';

export function useCountdown(seconds: number, running: boolean, onDone?: () => void) {
  const [remaining, setRemaining] = useState(seconds);
  const [prevSeconds, setPrevSeconds] = useState(seconds);
  const tickedRef = useRef<number[]>([]);

  // Reset the countdown when the target changes (adjust-state-during-render,
  // the React-recommended alternative to an effect for prop-driven resets).
  if (prevSeconds !== seconds) {
    setPrevSeconds(seconds);
    setRemaining(seconds);
  }

  const fireDone = useEffectEvent(() => {
    onDone?.();
  });

  useEffect(() => {
    if (!running || seconds <= 0) return;
    tickedRef.current = [];
    const startedAt = Date.now();
    const interval = setInterval(() => {
      const left = Math.max(0, seconds - Math.floor((Date.now() - startedAt) / 1000));
      setRemaining(left);
      if (left > 0 && left <= 10 && !tickedRef.current.includes(left) && seconds > 20) {
        tickedRef.current.push(left);
        tickHaptic();
      }
      if (left === 0) {
        clearInterval(interval);
        timeUp();
        fireDone();
      }
    }, 250);
    return () => clearInterval(interval);
  }, [running, seconds]);

  return { remaining, reset: () => setRemaining(seconds) };
}
