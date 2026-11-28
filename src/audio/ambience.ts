export interface Ambience {
  /** Must be called from a user gesture; browsers block audio otherwise. */
  setActive(active: boolean): void;
  dispose(): void;
}

const ACTIVE_GAIN = 0.025;

/**
 * Procedural room tone: a filtered low hum, no assets. It carries atmosphere
 * only, never clue information, so it can fail silently on audio-blocked hosts.
 */
export function createAmbience(): Ambience {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  const oscillators: OscillatorNode[] = [];
  let disposed = false;

  function ensure(): AudioContext | null {
    if (disposed) return null;
    if (context !== null) return context;

    try {
      context = new AudioContext();
    } catch {
      return null;
    }

    const masterNode = context.createGain();
    masterNode.gain.value = 0;
    masterNode.connect(context.destination);
    master = masterNode;

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.7;
    filter.connect(masterNode);

    const voices: readonly (readonly [number, number])[] = [
      [58, 0.5],
      [92, 0.25],
      [146, 0.1],
    ];
    for (const [frequency, level] of voices) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = level;
      oscillator.connect(gain).connect(filter);
      oscillator.start();
      oscillators.push(oscillator);
    }

    // Slow drift on the cutoff; a static low hum reads as a test tone.
    const lfo = context.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = context.createGain();
    lfoDepth.gain.value = 70;
    lfo.connect(lfoDepth).connect(filter.frequency);
    lfo.start();
    oscillators.push(lfo);

    return context;
  }

  return {
    setActive(active: boolean): void {
      // Muting before the first gesture must not construct an AudioContext.
      if (!active && context === null) return;
      const ctx = ensure();
      if (ctx === null || master === null) return;
      void ctx.resume().catch(() => undefined);

      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(active ? ACTIVE_GAIN : 0, now, 0.5);
    },

    dispose(): void {
      disposed = true;
      for (const oscillator of oscillators) {
        try {
          oscillator.stop();
          oscillator.disconnect();
        } catch {
          // Already stopped by the browser.
        }
      }
      oscillators.length = 0;
      master?.disconnect();
      master = null;
      if (context !== null) {
        void context.close().catch(() => undefined);
        context = null;
      }
    },
  };
}
