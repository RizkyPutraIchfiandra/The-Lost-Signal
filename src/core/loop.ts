export const MAX_DELTA_SECONDS = 0.1;

/**
 * Clamped frame delta. Guards against tab-restore gaps, NaN clocks, and
 * any negative jump that would move the player backwards.
 */
export function frameDelta(nowMs: number, previousMs: number, maxSeconds = MAX_DELTA_SECONDS): number {
  const seconds = (nowMs - previousMs) / 1000;
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.min(seconds, maxSeconds);
}

export interface LoopHandle {
  stop(): void;
}

export function startLoop(onFrame: (deltaSeconds: number) => void): LoopHandle {
  let previous = performance.now();
  let handle = 0;
  let running = true;

  const step = (): void => {
    if (!running) return;
    handle = requestAnimationFrame(step);
    const now = performance.now();
    const delta = frameDelta(now, previous);
    previous = now;
    onFrame(delta);
  };

  handle = requestAnimationFrame(step);

  return {
    stop(): void {
      running = false;
      cancelAnimationFrame(handle);
    },
  };
}
