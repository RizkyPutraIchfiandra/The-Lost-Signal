export interface Music {
  /** Starts the score; must first be called from a user gesture. */
  start(): void;
  setVolume(volume: number): void;
  /** Dips the score under voice lines and panels. */
  setDucked(ducked: boolean): void;
  dispose(): void;
}

/** Overall level of the score before the user's volume sliders. */
const MUSIC_GAIN = 0.16;
const DUCK_FACTOR = 0.45;

/**
 * Chord roots (Hz) of a slow minor progression: Am, F, C, Em. Each chord is a
 * root, third and fifth, voiced in the mid range so laptop speakers carry it.
 */
const CHORDS: readonly (readonly number[])[] = [
  [220.0, 261.63, 329.63],
  [174.61, 220.0, 261.63],
  [196.0, 246.94, 329.63],
  [164.81, 196.0, 246.94],
];
/** A-minor pentatonic, one octave up, for the sparse bell line. */
const BELL_NOTES: readonly number[] = [440, 523.25, 587.33, 659.25, 783.99, 880];
const CHORD_SECONDS = 9;

/**
 * Procedural background score: a detuned pad that drifts through four minor
 * chords, with a soft bell motif through a feedback delay. No audio assets.
 */
export function createMusic(): Music {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let padBus: GainNode | null = null;
  let bellBus: GainNode | null = null;
  let timer = 0;
  let chordIndex = 0;
  let volume = 1;
  let ducked = false;
  let started = false;
  let disposed = false;

  function targetGain(): number {
    return MUSIC_GAIN * volume * (ducked ? DUCK_FACTOR : 1);
  }

  function ensure(): AudioContext | null {
    if (disposed) return null;
    if (context !== null) return context;
    try {
      context = new AudioContext();
    } catch {
      return null;
    }
    const out = context.createGain();
    out.gain.value = 0;
    out.connect(context.destination);
    master = out;

    // Pad: warm low-pass so the saws read as strings, not a buzz.
    const padFilter = context.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 900;
    padFilter.Q.value = 0.6;
    padFilter.connect(out);
    padBus = context.createGain();
    padBus.gain.value = 1;
    padBus.connect(padFilter);

    // Bells: a feedback delay gives the room a long tail.
    bellBus = context.createGain();
    bellBus.gain.value = 1;
    const delay = context.createDelay(2);
    delay.delayTime.value = 0.48;
    const feedback = context.createGain();
    feedback.gain.value = 0.42;
    const wet = context.createGain();
    wet.gain.value = 0.5;
    bellBus.connect(out);
    bellBus.connect(delay);
    delay.connect(feedback).connect(delay);
    delay.connect(wet).connect(out);
    return context;
  }

  function playChord(ctx: AudioContext): void {
    if (padBus === null) return;
    const notes = CHORDS[chordIndex % CHORDS.length] ?? CHORDS[0] ?? [];
    chordIndex += 1;
    const now = ctx.currentTime;
    const end = now + CHORD_SECONDS + 3;
    for (const frequency of notes) {
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = frequency;
        osc.detune.value = detune;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.05, now + 3);
        gain.gain.setValueAtTime(0.05, now + CHORD_SECONDS);
        gain.gain.linearRampToValueAtTime(0.0001, end);
        osc.connect(gain).connect(padBus);
        osc.start(now);
        osc.stop(end + 0.05);
      }
    }
    // Sub root an octave down, so the chord has a floor on headphones.
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = (notes[0] ?? 220) / 2;
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.12, now + 3);
    subGain.gain.linearRampToValueAtTime(0.0001, end);
    sub.connect(subGain).connect(padBus);
    sub.start(now);
    sub.stop(end + 0.05);

    // Two or three bell notes scattered across the chord.
    const bells = 2 + Math.floor(Math.random() * 2);
    for (let index = 0; index < bells; index += 1) {
      const at = now + 1.5 + Math.random() * (CHORD_SECONDS - 2);
      const note = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)] ?? 440;
      playBell(ctx, note, at);
    }
  }

  function playBell(ctx: AudioContext, frequency: number, at: number): void {
    if (bellBus === null) return;
    for (const [ratio, level] of [
      [1, 0.09],
      [2.01, 0.025],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency * ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.6);
      osc.connect(gain).connect(bellBus);
      osc.start(at);
      osc.stop(at + 2.7);
    }
  }

  function applyGain(seconds: number): void {
    if (context === null || master === null || !started) return;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(targetGain(), now, seconds);
  }

  return {
    start(): void {
      const ctx = ensure();
      if (ctx === null) return;
      void ctx.resume().catch(() => undefined);
      if (started) return;
      started = true;
      applyGain(1.5);
      playChord(ctx);
      timer = window.setInterval(() => {
        if (context !== null && context.state === 'running') playChord(context);
      }, CHORD_SECONDS * 1000);
    },

    setVolume(next: number): void {
      volume = Math.min(Math.max(next, 0), 1);
      applyGain(0.1);
    },

    setDucked(next: boolean): void {
      if (next === ducked) return;
      ducked = next;
      applyGain(0.4);
    },

    dispose(): void {
      disposed = true;
      window.clearInterval(timer);
      master?.disconnect();
      master = null;
      padBus = null;
      bellBus = null;
      if (context !== null) {
        void context.close().catch(() => undefined);
        context = null;
      }
    },
  };
}
