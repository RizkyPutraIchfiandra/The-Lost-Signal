import {
  ARCHIVE_TARGET_ID,
  recordById,
  type ArchiveRecordId,
} from '../content/chapter1/archive';

export const ARCHIVE_PUZZLE_ID = 'archive-match' as const;
export type ArchivePuzzleId = typeof ARCHIVE_PUZZLE_ID;

export const ARCHIVE_OBJECTIVE =
  'Match the recovered header to its archive record. Open a record to read it before matching.';

export const ARCHIVE_HINTS: readonly string[] = [
  'The recovered header is timestamped 23:12, after the 23:00 shutdown.',
  'LOG 09-114 is the only 23:12 record on 44.700 MHz that carries the telemetry line.',
];

export interface ArchiveState {
  readonly selectedId: ArchiveRecordId | null;
  readonly hintLevel: number;
  readonly solved: boolean;
}

export interface ArchiveAttempt {
  readonly recordId: ArchiveRecordId;
  readonly correct: boolean;
}

export interface ArchiveSolvedEvent {
  readonly type: 'solved';
  readonly puzzleId: ArchivePuzzleId;
}

export type ArchivePuzzleEvent = ArchiveSolvedEvent;

export interface ArchivePuzzle {
  readonly puzzleId: ArchivePuzzleId;
  state(): ArchiveState;
  lastAttempt(): ArchiveAttempt | null;
  select(id: string): ArchiveState;
  hint(): ArchiveState;
  verify(): ArchiveAttempt | null;
  reset(): ArchiveState;
  subscribe(listener: (event: ArchivePuzzleEvent) => void): () => void;
}

/** Pure: the stable record ID decides, never the visible label. */
export function isTargetRecord(id: string): boolean {
  return id === ARCHIVE_TARGET_ID;
}

export function initialState(): ArchiveState {
  return { selectedId: null, hintLevel: 0, solved: false };
}

export function createArchivePuzzle(solved = false): ArchivePuzzle {
  let state = solved
    ? { selectedId: ARCHIVE_TARGET_ID, hintLevel: 0, solved: true }
    : initialState();
  let lastAttempt: ArchiveAttempt | null = null;
  const listeners = new Set<(event: ArchivePuzzleEvent) => void>();

  return {
    puzzleId: ARCHIVE_PUZZLE_ID,

    state(): ArchiveState {
      return state;
    },

    lastAttempt(): ArchiveAttempt | null {
      return lastAttempt;
    },

    select(id: string): ArchiveState {
      if (state.solved) return state;
      // Unknown IDs are ignored rather than stored as a bogus selection.
      const record = recordById(id);
      if (record === undefined) return state;
      state = { ...state, selectedId: record.id };
      lastAttempt = null;
      return state;
    },

    hint(): ArchiveState {
      if (state.solved || state.hintLevel >= ARCHIVE_HINTS.length) return state;
      state = { ...state, hintLevel: state.hintLevel + 1 };
      return state;
    },

    verify(): ArchiveAttempt | null {
      if (state.solved || state.selectedId === null) return lastAttempt;
      const correct = isTargetRecord(state.selectedId);
      lastAttempt = { recordId: state.selectedId, correct };

      if (correct) {
        state = { ...state, solved: true };
        for (const listener of [...listeners]) {
          listener({ type: 'solved', puzzleId: ARCHIVE_PUZZLE_ID });
        }
      }

      return lastAttempt;
    },

    reset(): ArchiveState {
      // A confirmed match stays; hints already revealed stay known.
      if (state.solved) return state;
      state = { ...initialState(), hintLevel: state.hintLevel };
      lastAttempt = null;
      return state;
    },

    subscribe(listener: (event: ArchivePuzzleEvent) => void): () => void {
      listeners.add(listener);
      return (): void => {
        listeners.delete(listener);
      };
    },
  };
}
