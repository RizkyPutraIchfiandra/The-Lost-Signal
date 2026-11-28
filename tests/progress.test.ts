import { describe, expect, it } from 'vitest';
import { createArchivePuzzle } from '../src/puzzles/archive';
import { createFusePuzzle, solvedWiring, validateWiring } from '../src/puzzles/fuse';
import { CARRIER, createTuningPuzzle } from '../src/puzzles/tuning';
import type { StorageLike } from '../src/persistence/evidenceSave';
import {
  EMPTY_PROGRESS,
  PROGRESS_SAVE_KEY,
  PROGRESS_SAVE_VERSION,
  loadProgressSave,
  parseProgressSave,
  saveProgressSave,
  serializeProgressSave,
} from '../src/persistence/progressSave';

const complete = {
  power: true,
  receiver: true,
  archive: true,
  chapterComplete: true,
};

function memoryStorage(): StorageLike {
  const memory = new Map<string, string>();
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => {
      memory.set(key, value);
    },
  };
}

describe('progress persistence', () => {
  it('round-trips every flag', () => {
    expect(parseProgressSave(serializeProgressSave(complete))).toEqual(complete);
    expect(parseProgressSave(serializeProgressSave(EMPTY_PROGRESS))).toEqual(EMPTY_PROGRESS);
  });

  it('starts fresh on missing, corrupt or outdated saves', () => {
    expect(parseProgressSave(null)).toBeNull();
    expect(parseProgressSave('not json')).toBeNull();
    expect(parseProgressSave('[]')).toBeNull();
    expect(parseProgressSave(JSON.stringify({ version: PROGRESS_SAVE_VERSION }))).toBeNull();
    expect(
      parseProgressSave(JSON.stringify({ version: PROGRESS_SAVE_VERSION, progress: [] })),
    ).toBeNull();
    expect(parseProgressSave(JSON.stringify({ version: 99, progress: complete }))).toBeNull();
  });

  it('treats anything except true as not done', () => {
    const raw = JSON.stringify({
      version: PROGRESS_SAVE_VERSION,
      progress: { power: 'yes', receiver: 1, archive: null, chapterComplete: true },
    });
    expect(parseProgressSave(raw)).toEqual({ ...EMPTY_PROGRESS, chapterComplete: true });
  });

  it('saves and loads through storage', () => {
    const storage = memoryStorage();
    saveProgressSave(storage, complete);
    expect(storage.getItem(PROGRESS_SAVE_KEY)).toContain(`"version":${PROGRESS_SAVE_VERSION}`);
    expect(loadProgressSave(storage)).toEqual(complete);
    expect(loadProgressSave(null)).toBeNull();
  });

  it('survives throwing storage', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadProgressSave(broken)).toBeNull();
    expect(() => saveProgressSave(broken, complete)).not.toThrow();
  });
});

describe('puzzles restored from a save', () => {
  it('restores the fuse board already solved with valid wiring', () => {
    const puzzle = createFusePuzzle(true);
    expect(puzzle.state().solved).toBe(true);
    expect(validateWiring(solvedWiring()).solved).toBe(true);
    expect(puzzle.attempt()).toBeNull();
  });

  it('restores the receiver locked on the carrier', () => {
    const puzzle = createTuningPuzzle(true);
    expect(puzzle.state()).toEqual({ dial: CARRIER, hintLevel: 0, solved: true });
  });

  it('restores the archive match without inventing an attempt', () => {
    const puzzle = createArchivePuzzle(true);
    expect(puzzle.state().solved).toBe(true);
    expect(puzzle.lastAttempt()).toBeNull();
  });

  it('keeps the default unsolved state when no save exists', () => {
    expect(createFusePuzzle().state().solved).toBe(false);
    expect(createTuningPuzzle().state().solved).toBe(false);
    expect(createArchivePuzzle().state().solved).toBe(false);
  });
});
