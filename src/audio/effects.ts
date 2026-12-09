/**
 * Procedural effects: every sound is synthesised, so the pack ships no audio
 * assets for footsteps, panels or puzzles. The context is created on the first
 * user gesture, which keeps autoplay policy happy.
 */
export type EffectName =
  | 'step'
  | 'click'
  | 'tick'
  | 'static'
  | 'paper'
  | 'success'
  | 'failure'
  | 'power'
  | 'signal'
  | 'notify'
  | 'objective'
  | 'open'
  | 'close';

/**
 * Effects were written very quiet; this lifts the whole bus, and a compressor
 * keeps stacked sounds from clipping.
 */
const OUTPUT_GAIN = 2.6;

export interface SoundAt {
  readonly x: number;
  readonly z: number;
}

export interface Effects {
  /** Must be called from a user gesture before anything is audible. */
  setActive(active: boolean): void;
  setVolume(volume: number): void;
  /** Player pose, so nearby equipment sounds sit in the stereo field. */
  setListener(x: number, z: number, yaw: number): void;
  play(name: EffectName, at?: SoundAt): void;
  dispose(): void;
}

export function createEffects(): Effects {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let noiseBuffer: AudioBuffer | null = null;
  let disposed = false;
  let volume = 1;
  let listener = { x: 0, z: 0, yaw: 0 };

  function ensure(): AudioContext | null {
    if (disposed) return null;
    if (context !== null) return context;
    try {
      context = new AudioContext();
    } catch {
      return null;
    }
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 8;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;
    const boost = context.createGain();
    boost.gain.value = OUTPUT_GAIN;
    boost.connect(limiter).connect(context.destination);
    const node = context.createGain();
    node.gain.value = volume;
    node.connect(boost);
    master = node;
    return context;
  }

  function noise(ctx: AudioContext): AudioBuffer {
    if (noiseBuffer !== null) return noiseBuffer;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    noiseBuffer = buffer;
    return buffer;
  }

  /** Gain and stereo position from the listener pose. */
  function spatial(at: SoundAt | undefined): { gain: number; pan: number } {
    if (at === undefined) return { gain: 1, pan: 0 };
    const dx = at.x - listener.x;
    const dz = at.z - listener.z;
    const distance = Math.hypot(dx, dz);
    const gain = Math.min(Math.max(1 - distance / 14, 0), 1);
    if (distance < 0.001) return { gain: 1, pan: 0 };
    const rightX = Math.cos(listener.yaw);
    const rightZ = -Math.sin(listener.yaw);
    const pan = Math.min(Math.max((dx * rightX + dz * rightZ) / distance, -1), 1) * 0.75;
    return { gain, pan };
  }

  function chain(ctx: AudioContext, level: number, at: SoundAt | undefined): GainNode | null {
    if (master === null) return null;
    const { gain, pan } = spatial(at);
    const node = ctx.createGain();
    node.gain.value = level * gain;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      node.connect(panner).connect(master);
    } else {
      node.connect(master);
    }
    return node;
  }

  function tone(
    ctx: AudioContext,
    frequency: number,
    duration: number,
    type: OscillatorType,
    level: number,
    at: SoundAt | undefined,
    endFrequency = frequency,
  ): void {
    const output = chain(ctx, level, at);
    if (output === null) return;
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    const now = ctx.currentTime;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), now + duration);
    output.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(output);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function hiss(
    ctx: AudioContext,
    duration: number,
    frequency: number,
    q: number,
    level: number,
    at: SoundAt | undefined,
    type: BiquadFilterType = 'bandpass',
  ): void {
    const output = chain(ctx, level, at);
    if (output === null) return;
    const source = ctx.createBufferSource();
    source.buffer = noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const now = ctx.currentTime;
    output.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(output);
    source.start(now);
    source.stop(now + duration + 0.02);
  }

  const recipes: Record<EffectName, (ctx: AudioContext, at: SoundAt | undefined) => void> = {
    // Shoe on linoleum: a scuff in the mid range plus a heel knock, slightly
    // varied so a walk does not sound like a metronome.
    step: (ctx, at) => {
      const vary = 0.85 + Math.random() * 0.3;
      hiss(ctx, 0.07, 1100 * vary, 1.4, 0.16, at);
      hiss(ctx, 0.11, 520 * vary, 0.9, 0.12, at, 'lowpass');
      tone(ctx, 130 * vary, 0.06, 'triangle', 0.09, at, 80);
    },
    click: (ctx, at) => {
      tone(ctx, 1800, 0.035, 'square', 0.05, at, 600);
      tone(ctx, 240, 0.05, 'triangle', 0.08, at, 120);
    },
    notify: (ctx, at) => {
      tone(ctx, 880, 0.18, 'sine', 0.1, at);
      window.setTimeout(() => tone(ctx, 1318.5, 0.3, 'sine', 0.09, at), 110);
    },
    objective: (ctx, at) => {
      tone(ctx, 392, 0.3, 'triangle', 0.1, at);
      window.setTimeout(() => tone(ctx, 523.25, 0.3, 'triangle', 0.1, at), 140);
      window.setTimeout(() => tone(ctx, 783.99, 0.6, 'sine', 0.09, at), 280);
      hiss(ctx, 0.25, 3000, 0.8, 0.03, at);
    },
    open: (ctx, at) => {
      hiss(ctx, 0.16, 2400, 0.9, 0.08, at);
      tone(ctx, 300, 0.12, 'triangle', 0.07, at, 620);
    },
    close: (ctx, at) => {
      hiss(ctx, 0.12, 1600, 0.9, 0.06, at);
      tone(ctx, 560, 0.1, 'triangle', 0.06, at, 260);
    },
    tick: (ctx, at) => tone(ctx, 2100, 0.03, 'sine', 0.045, at, 1600),
    static: (ctx, at) => {
      hiss(ctx, 0.45, 1700, 1.1, 0.14, at);
      hiss(ctx, 0.22, 3200, 0.7, 0.05, at);
      tone(ctx, 320, 0.3, 'sawtooth', 0.02, at, 180);
    },
    paper: (ctx, at) => hiss(ctx, 0.2, 3400, 0.6, 0.07, at, 'highpass'),
    success: (ctx, at) => {
      tone(ctx, 523, 0.35, 'triangle', 0.1, at);
      tone(ctx, 784, 0.45, 'triangle', 0.09, at);
      tone(ctx, 1046, 0.6, 'sine', 0.06, at);
    },
    failure: (ctx, at) => {
      tone(ctx, 190, 0.32, 'sawtooth', 0.08, at, 110);
      hiss(ctx, 0.18, 700, 0.8, 0.05, at, 'lowpass');
    },
    power: (ctx, at) => {
      tone(ctx, 50, 1.1, 'sine', 0.1, at, 118);
      hiss(ctx, 0.8, 260, 0.8, 0.06, at, 'lowpass');
    },
    signal: (ctx, at) => {
      tone(ctx, 660, 0.9, 'sine', 0.05, at, 620);
      hiss(ctx, 0.9, 2400, 1.2, 0.045, at);
    },
  };

  return {
    setActive(active: boolean): void {
      const ctx = ensure();
      if (ctx === null) return;
      if (active) void ctx.resume().catch(() => undefined);
    },

    setVolume(next: number): void {
      volume = Math.min(Math.max(next, 0), 1);
      if (master === null || context === null) return;
      master.gain.setTargetAtTime(volume, context.currentTime, 0.08);
    },

    setListener(x: number, z: number, yaw: number): void {
      listener = { x, z, yaw };
    },

    play(name: EffectName, at?: SoundAt): void {
      if (disposed) return;
      const ctx = ensure();
      if (ctx === null) return;
      void ctx.resume().catch(() => undefined);
      recipes[name](ctx, at);
    },

    dispose(): void {
      disposed = true;
      master?.disconnect();
      master = null;
      noiseBuffer = null;
      if (context !== null) {
        void context.close().catch(() => undefined);
        context = null;
      }
    },
  };
}
