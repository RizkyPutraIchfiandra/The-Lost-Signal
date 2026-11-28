import { describe, expect, it, vi } from 'vitest';
import {
  ARCHIVE_HEADER,
  ARCHIVE_RECORDS,
  ARCHIVE_TARGET_ID,
  recordById,
} from '../src/content/chapter1/archive';
import {
  ARCHIVE_HINTS,
  ARCHIVE_PUZZLE_ID,
  createArchivePuzzle,
  initialState,
  isTargetRecord,
} from '../src/puzzles/archive';

describe('archive content', () => {
  it('uses unique stable ids', () => {
    const ids = ARCHIVE_RECORDS.map((record) => record.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('resolves every record by id and the target exists', () => {
    for (const record of ARCHIVE_RECORDS) {
      expect(recordById(record.id)).toBe(record);
    }
    expect(recordById(ARCHIVE_TARGET_ID)).toBeDefined();
  });

  it('makes the header identify exactly one record', () => {
    const matches = ARCHIVE_RECORDS.filter(
      (record) =>
        record.timestamp === ARCHIVE_HEADER.timestamp &&
        record.frequency === ARCHIVE_HEADER.frequency &&
        record.body.join(' ').includes(ARCHIVE_HEADER.phrase),
    );
    expect(matches.map((record) => record.id)).toEqual([ARCHIVE_TARGET_ID]);
  });

  it('keeps every record inspectable', () => {
    for (const record of ARCHIVE_RECORDS) {
      expect(record.label.length).toBeGreaterThan(0);
      expect(record.body.length).toBeGreaterThan(0);
    }
  });
});

describe('isTargetRecord', () => {
  it('matches by stable id, not by label text', () => {
    expect(isTargetRecord(ARCHIVE_TARGET_ID)).toBe(true);
    expect(isTargetRecord('LOG 09-114')).toBe(false);
    expect(isTargetRecord('log-09-121')).toBe(false);
  });
});

describe('archive puzzle session', () => {
  it('starts empty, unsolved, with no hint', () => {
    const puzzle = createArchivePuzzle();
    expect(puzzle.puzzleId).toBe(ARCHIVE_PUZZLE_ID);
    expect(puzzle.state()).toEqual(initialState());
    expect(puzzle.lastAttempt()).toBeNull();
  });

  it('selects a known record and ignores an unknown id', () => {
    const puzzle = createArchivePuzzle();
    expect(puzzle.select('log-09-107').selectedId).toBe('log-09-107');
    expect(puzzle.select('log-99-999').selectedId).toBe('log-09-107');
  });

  it('returns null and emits nothing without a selection', () => {
    const puzzle = createArchivePuzzle();
    const listener = vi.fn();
    puzzle.subscribe(listener);

    expect(puzzle.verify()).toBeNull();
    expect(puzzle.state().solved).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('rejects a wrong record without emitting an event', () => {
    const puzzle = createArchivePuzzle();
    const listener = vi.fn();
    puzzle.subscribe(listener);

    puzzle.select('log-09-118');
    const attempt = puzzle.verify();

    expect(attempt).toEqual({ recordId: 'log-09-118', correct: false });
    expect(puzzle.state().solved).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('clears a stale verdict when another record is selected', () => {
    const puzzle = createArchivePuzzle();
    puzzle.select('log-09-118');
    puzzle.verify();
    expect(puzzle.lastAttempt()).not.toBeNull();

    puzzle.select('log-09-114');
    expect(puzzle.lastAttempt()).toBeNull();
  });

  it('emits exactly one typed event when the target record matches', () => {
    const puzzle = createArchivePuzzle();
    const listener = vi.fn();
    puzzle.subscribe(listener);

    puzzle.select(ARCHIVE_TARGET_ID);
    expect(puzzle.verify()).toEqual({ recordId: ARCHIVE_TARGET_ID, correct: true });

    expect(puzzle.state().solved).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      type: 'solved',
      puzzleId: ARCHIVE_PUZZLE_ID,
    });

    puzzle.verify();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lets the listener see the solved state', () => {
    const puzzle = createArchivePuzzle();
    let solvedWhenNotified = false;
    puzzle.subscribe(() => {
      solvedWhenNotified = puzzle.state().solved;
    });

    puzzle.select(ARCHIVE_TARGET_ID);
    puzzle.verify();

    expect(solvedWhenNotified).toBe(true);
  });

  it('reveals hints one at a time and saturates', () => {
    const puzzle = createArchivePuzzle();

    expect(puzzle.hint().hintLevel).toBe(1);
    expect(puzzle.hint().hintLevel).toBe(ARCHIVE_HINTS.length);
    expect(puzzle.hint().hintLevel).toBe(ARCHIVE_HINTS.length);
    expect(ARCHIVE_HINTS[ARCHIVE_HINTS.length - 1]).toContain(ARCHIVE_TARGET_ID.slice(4));
  });

  it('resets selection and verdict but keeps hints', () => {
    const puzzle = createArchivePuzzle();
    puzzle.select('log-09-118');
    puzzle.verify();
    puzzle.hint();

    puzzle.reset();

    expect(puzzle.state().selectedId).toBeNull();
    expect(puzzle.state().solved).toBe(false);
    expect(puzzle.state().hintLevel).toBe(1);
    expect(puzzle.lastAttempt()).toBeNull();
  });

  it('cannot be reselected, reset or hinted after matching', () => {
    const puzzle = createArchivePuzzle();
    puzzle.select(ARCHIVE_TARGET_ID);
    puzzle.verify();

    const solved = puzzle.state();
    puzzle.select('log-09-098');
    puzzle.reset();
    puzzle.hint();

    expect(puzzle.state()).toBe(solved);
    expect(puzzle.state().selectedId).toBe(ARCHIVE_TARGET_ID);
    expect(puzzle.state().hintLevel).toBe(0);
  });

  it('unsubscribes listeners', () => {
    const puzzle = createArchivePuzzle();
    const listener = vi.fn();
    const unsubscribe = puzzle.subscribe(listener);
    unsubscribe();

    puzzle.select(ARCHIVE_TARGET_ID);
    puzzle.verify();

    expect(listener).not.toHaveBeenCalled();
  });
});
