/** Nearest-rank percentile over a copy; input is never mutated. */
export function percentile(samples: readonly number[], fraction: number): number {
  if (samples.length === 0) return 0;
  const sorted = [...samples].sort((a, b) => a - b);
  const clamped = Math.min(Math.max(fraction, 0), 1);
  const index = Math.min(sorted.length - 1, Math.floor(clamped * sorted.length));
  return sorted[index] ?? 0;
}

export interface RenderStats {
  calls: number;
  triangles: number;
}

export interface DebugOverlay {
  frame(deltaSeconds: number, stats: RenderStats): void;
  setState(readout: () => string): void;
  dispose(): void;
}

const SAMPLE_COUNT = 120;
const UPDATE_INTERVAL_MS = 250;

/** Opt-in via ?debug=1. Reads renderer.info, so it measures real frames. */
export function createDebugOverlay(parent: HTMLElement): DebugOverlay {
  const element = document.createElement('pre');
  element.className = 'debug';
  element.setAttribute('aria-hidden', 'true');
  parent.append(element);

  const samples: number[] = [];
  let lastUpdate = 0;
  let readout: () => string = () => '';

  return {
    frame(deltaSeconds: number, stats: RenderStats): void {
      samples.push(deltaSeconds * 1000);
      if (samples.length > SAMPLE_COUNT) samples.shift();

      const now = performance.now();
      if (now - lastUpdate < UPDATE_INTERVAL_MS) return;
      lastUpdate = now;

      const average = samples.reduce((sum, value) => sum + value, 0) / Math.max(samples.length, 1);
      const fps = average > 0 ? (1000 / average).toFixed(0) : '0';
      element.textContent = [
        `${fps} fps | p50 ${percentile(samples, 0.5).toFixed(1)} ms | p99 ${percentile(samples, 0.99).toFixed(1)} ms`,
        `${stats.calls} calls | ${stats.triangles} tris`,
        readout(),
      ].join('\n');
    },

    setState(next: () => string): void {
      readout = next;
    },

    dispose(): void {
      element.remove();
    },
  };
}
