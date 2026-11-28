export const FUSE_PUZZLE_ID = 'fuse-routing' as const;
export type FusePuzzleId = typeof FUSE_PUZZLE_ID;

export const FUSE_RATINGS = [5, 15, 30] as const;
export type FuseRating = (typeof FUSE_RATINGS)[number];

export type CircuitId = 'lights' | 'vent' | 'receiver';

export interface CircuitSpec {
  readonly id: CircuitId;
  readonly label: string;
  readonly draw: number;
}

export const FUSE_CIRCUITS: readonly CircuitSpec[] = [
  { id: 'lights', label: 'Lighting ring', draw: 3.5 },
  { id: 'vent', label: 'Ventilation', draw: 11 },
  { id: 'receiver', label: 'Receiver feed', draw: 24 },
];

export const FUSE_CLUE =
  'Card taped inside the door: "Size each fuse to its circuit — the smallest rating that still covers the draw. Undersized blows the circuit; oversized protects nothing."';

export type Wiring = Readonly<Record<CircuitId, FuseRating>>;

export interface FuseState {
  readonly wiring: Wiring;
  readonly solved: boolean;
}

export type FuseVerdict = 'ok' | 'blown' | 'unprotected';

export interface FuseCheck {
  readonly circuit: CircuitSpec;
  readonly fuse: FuseRating;
  readonly verdict: FuseVerdict;
}

export interface FuseAttempt {
  readonly solved: boolean;
  readonly checks: readonly FuseCheck[];
}

export interface FuseSolvedEvent {
  readonly type: 'solved';
  readonly puzzleId: FusePuzzleId;
}

export type FusePuzzleEvent = FuseSolvedEvent;

export interface FusePuzzle {
  readonly puzzleId: FusePuzzleId;
  state(): FuseState;
  attempt(): FuseAttempt | null;
  cycle(circuit: CircuitId): FuseState;
  energize(): FuseAttempt;
  reset(): FuseState;
  subscribe(listener: (event: FusePuzzleEvent) => void): () => void;
}

/** Smallest rating that still covers the draw. */
export function fuseFor(draw: number): FuseRating {
  return FUSE_RATINGS.find((rating) => rating >= draw) ?? 30;
}

export function nextFuse(fuse: FuseRating): FuseRating {
  const index = FUSE_RATINGS.indexOf(fuse);
  return FUSE_RATINGS[(index + 1) % FUSE_RATINGS.length] ?? FUSE_RATINGS[0];
}

export function initialState(): FuseState {
  return {
    wiring: { lights: 30, vent: 30, receiver: 30 },
    solved: false,
  };
}

/** The wiring a restored save must show; the puzzle only stores completion. */
export function solvedWiring(): Wiring {
  const rating = (id: CircuitId): FuseRating => {
    const circuit = FUSE_CIRCUITS.find((entry) => entry.id === id);
    return fuseFor(circuit?.draw ?? 0);
  };
  return { lights: rating('lights'), vent: rating('vent'), receiver: rating('receiver') };
}

/** Pure: same wiring always gives the same verdicts. */
export function validateWiring(wiring: Wiring): FuseAttempt {
  const checks = FUSE_CIRCUITS.map((circuit) => {
    const fuse = wiring[circuit.id];
    const needed = fuseFor(circuit.draw);
    const verdict: FuseVerdict =
      fuse === needed ? 'ok' : fuse < needed ? 'blown' : 'unprotected';
    return { circuit, fuse, verdict };
  });
  return { solved: checks.every((check) => check.verdict === 'ok'), checks };
}

/**
 * Session wrapper. It owns nothing but wiring and completion events; the
 * renderer, UI and story decide what a solved puzzle means.
 */
export function createFusePuzzle(solved = false): FusePuzzle {
  let state = solved ? { wiring: solvedWiring(), solved: true } : initialState();
  let attempt: FuseAttempt | null = null;
  const listeners = new Set<(event: FusePuzzleEvent) => void>();

  return {
    puzzleId: FUSE_PUZZLE_ID,

    state(): FuseState {
      return state;
    },

    attempt(): FuseAttempt | null {
      return attempt;
    },

    cycle(circuit: CircuitId): FuseState {
      if (state.solved) return state;
      state = {
        wiring: { ...state.wiring, [circuit]: nextFuse(state.wiring[circuit]) },
        solved: false,
      };
      attempt = null;
      return state;
    },

    energize(): FuseAttempt {
      const result = validateWiring(state.wiring);
      attempt = result;

      if (result.solved && !state.solved) {
        state = { wiring: state.wiring, solved: true };
        for (const listener of [...listeners]) {
          listener({ type: 'solved', puzzleId: FUSE_PUZZLE_ID });
        }
      }

      return result;
    },

    reset(): FuseState {
      // A solved board stays solved; reset is a retry for a failed attempt.
      if (state.solved) return state;
      state = initialState();
      attempt = null;
      return state;
    },

    subscribe(listener: (event: FusePuzzleEvent) => void): () => void {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
  };
}
