export const TUNING_PUZZLE_ID = 'frequency-tuning' as const;
export type TuningPuzzleId = typeof TUNING_PUZZLE_ID;

/** Receiver band, in MHz. The dial starts at the bottom of the band. */
export const DIAL_MIN = 44;
export const DIAL_MAX = 45.5;

export const CARRIER = 44.7;
/** Inclusive tolerance in MHz. */
export const TOLERANCE = 0.05;

/** The clue body lives in the control room maintenance note. */
export const TUNING_OBJECTIVE =
  'Lock the receiver onto the array carrier. The control room maintenance note records the figure.';

export const TUNING_HINTS: readonly string[] = [
  'The maintenance note in the control room is the only record of the carrier.',
  'Dial 44.700 MHz. The receiver accepts 44.650 to 44.750 MHz.',
];

export const TUNING_TRANSMISSION: readonly string[] = [
  '— RECOVERED TRANSMISSION · 44.700 MHz —',
  '"Station 09, this is the array. Your telemetry stopped at 23:12."',
  '"Confirm you are receiving. Reply on the old band."',
];

/**
 * Compared in thousandths: `44.75 - 44.7` is 0.050000000000004 in floats, which
 * would fail a raw `<= TOLERANCE` check at the top edge of the band.
 */
function toMilli(value: number): number {
  return Math.round(value * 1000);
}

const CARRIER_MILLI = toMilli(CARRIER);
const TOLERANCE_MILLI = toMilli(TOLERANCE);

/** Rounds to the displayed precision and clamps it to the band. */
export function snapDial(value: number): number {
  const clamped = Math.min(Math.max(value, DIAL_MIN), DIAL_MAX);
  return toMilli(clamped) / 1000;
}

/** Inclusive on both edges: 44.650 and 44.750 both lock. */
export function withinTolerance(dial: number): boolean {
  return Math.abs(toMilli(dial) - CARRIER_MILLI) <= TOLERANCE_MILLI;
}

export function formatMhz(value: number): string {
  return `${value.toFixed(3)} MHz`;
}

export interface TuningState {
  readonly dial: number;
  readonly hintLevel: number;
  readonly solved: boolean;
}

export interface TuningAttempt {
  readonly locked: boolean;
  readonly dial: number;
}

export interface TuningSolvedEvent {
  readonly type: 'solved';
  readonly puzzleId: TuningPuzzleId;
}

export type TuningPuzzleEvent = TuningSolvedEvent;

export interface TuningPuzzle {
  readonly puzzleId: TuningPuzzleId;
  state(): TuningState;
  lastAttempt(): TuningAttempt | null;
  setDial(value: number): TuningState;
  nudge(step: number): TuningState;
  hint(): TuningState;
  tune(): TuningAttempt;
  reset(): TuningState;
  subscribe(listener: (event: TuningPuzzleEvent) => void): () => void;
}

export function initialState(): TuningState {
  return { dial: DIAL_MIN, hintLevel: 0, solved: false };
}

/**
 * Session wrapper. Rules are pure functions above; this only holds the dial,
 * hint level and completion events. What a solved puzzle unlocks is decided by
 * the caller.
 */
export function createTuningPuzzle(solved = false): TuningPuzzle {
  let state = solved ? { dial: CARRIER, hintLevel: 0, solved: true } : initialState();
  let lastAttempt: TuningAttempt | null = null;
  const listeners = new Set<(event: TuningPuzzleEvent) => void>();

  function applyDial(value: number): TuningState {
    if (state.solved) return state;
    state = { ...state, dial: snapDial(value) };
    lastAttempt = null;
    return state;
  }

  function tune(): TuningAttempt {
    const locked = withinTolerance(state.dial);
    lastAttempt = { locked, dial: state.dial };

    if (locked && !state.solved) {
      state = { ...state, solved: true };
      for (const listener of [...listeners]) {
        listener({ type: 'solved', puzzleId: TUNING_PUZZLE_ID });
      }
    }

    return lastAttempt;
  }

  return {
    puzzleId: TUNING_PUZZLE_ID,

    state(): TuningState {
      return state;
    },

    lastAttempt(): TuningAttempt | null {
      return lastAttempt;
    },

    setDial(value: number): TuningState {
      return applyDial(value);
    },

    nudge(step: number): TuningState {
      return applyDial(state.dial + step);
    },

    hint(): TuningState {
      if (state.solved || state.hintLevel >= TUNING_HINTS.length) return state;
      state = { ...state, hintLevel: state.hintLevel + 1 };
      return state;
    },

    tune,

    reset(): TuningState {
      // A solved receiver stays locked; hints already revealed stay known.
      if (state.solved) return state;
      state = { ...initialState(), hintLevel: state.hintLevel };
      lastAttempt = null;
      return state;
    },

    subscribe(listener: (event: TuningPuzzleEvent) => void): () => void {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
  };
}
