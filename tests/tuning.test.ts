import { describe, expect, it, vi } from 'vitest';
import {
  CARRIER,
  DIAL_MAX,
  DIAL_MIN,
  TOLERANCE,
  TUNING_HINTS,
  TUNING_PUZZLE_ID,
  TUNING_TRANSMISSION,
  createTuningPuzzle,
  formatMhz,
  initialState,
  snapDial,
  withinTolerance,
} from '../src/puzzles/tuning';

describe('withinTolerance', () => {
  it('locks on the carrier', () => {
    expect(withinTolerance(CARRIER)).toBe(true);
    expect(withinTolerance(44.7)).toBe(true);
  });

  it('accepts both tolerant edges inclusively', () => {
    expect(withinTolerance(44.65)).toBe(true);
    expect(withinTolerance(44.75)).toBe(true);
    expect(withinTolerance(CARRIER - TOLERANCE)).toBe(true);
    expect(withinTolerance(CARRIER + TOLERANCE)).toBe(true);
  });

  it('rejects one step outside either edge', () => {
    expect(withinTolerance(44.64)).toBe(false);
    expect(withinTolerance(44.76)).toBe(false);
  });

  it('rejects the far ends of the band', () => {
    expect(withinTolerance(DIAL_MIN)).toBe(false);
    expect(withinTolerance(DIAL_MAX)).toBe(false);
  });
});

describe('snapDial', () => {
  it('keeps a dial value on the band', () => {
    expect(snapDial(44.7)).toBe(44.7);
    expect(snapDial(44.653)).toBe(44.653);
  });

  it('clamps outside the band', () => {
    expect(snapDial(40)).toBe(DIAL_MIN);
    expect(snapDial(99)).toBe(DIAL_MAX);
  });

  it('rounds to dial resolution', () => {
    expect(snapDial(44.70049)).toBe(44.7);
    expect(snapDial(44.69951)).toBe(44.7);
  });

  it('formats to three decimals', () => {
    expect(formatMhz(44.7)).toBe('44.700 MHz');
    expect(formatMhz(44.65)).toBe('44.650 MHz');
  });
});

describe('tuning puzzle session', () => {
  it('starts at the bottom of the band, unsolved, with no hint', () => {
    const puzzle = createTuningPuzzle();
    expect(puzzle.puzzleId).toBe(TUNING_PUZZLE_ID);
    expect(puzzle.state()).toEqual(initialState());
    expect(puzzle.state().dial).toBe(DIAL_MIN);
    expect(puzzle.lastAttempt()).toBeNull();
  });

  it('clamps nudges to the band and clears a stale verdict', () => {
    const puzzle = createTuningPuzzle();
    puzzle.setDial(45.1);
    puzzle.tune();
    expect(puzzle.lastAttempt()?.locked).toBe(false);

    puzzle.nudge(-999);
    expect(puzzle.state().dial).toBe(DIAL_MIN);
    expect(puzzle.lastAttempt()).toBeNull();

    puzzle.nudge(0.01);
    expect(puzzle.state().dial).toBe(44.01);
  });

  it('reports a failed attempt without emitting an event', () => {
    const puzzle = createTuningPuzzle();
    const listener = vi.fn();
    puzzle.subscribe(listener);

    puzzle.setDial(44.76);
    const attempt = puzzle.tune();

    expect(attempt.locked).toBe(false);
    expect(puzzle.state().solved).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });

  it('emits exactly one typed event when a boundary value locks', () => {
    const puzzle = createTuningPuzzle();
    const listener = vi.fn();
    puzzle.subscribe(listener);

    puzzle.setDial(44.65);
    expect(puzzle.tune().locked).toBe(true);

    expect(puzzle.state().solved).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      type: 'solved',
      puzzleId: TUNING_PUZZLE_ID,
    });

    puzzle.tune();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lets the listener see the solved state', () => {
    const puzzle = createTuningPuzzle();
    let solvedWhenNotified = false;
    puzzle.subscribe(() => {
      solvedWhenNotified = puzzle.state().solved;
    });

    puzzle.setDial(44.75);
    puzzle.tune();

    expect(solvedWhenNotified).toBe(true);
  });

  it('reveals hints one at a time and saturates at the last hint', () => {
    const puzzle = createTuningPuzzle();

    expect(puzzle.hint().hintLevel).toBe(1);
    expect(puzzle.hint().hintLevel).toBe(2);
    expect(puzzle.hint().hintLevel).toBe(TUNING_HINTS.length);
    expect(TUNING_HINTS[0]).toContain('maintenance note');
    expect(TUNING_HINTS[TUNING_HINTS.length - 1]).toContain('44.700');
  });

  it('resets a failed dial but keeps the hints already read', () => {
    const puzzle = createTuningPuzzle();
    puzzle.setDial(45.1);
    puzzle.tune();
    puzzle.hint();

    puzzle.reset();

    expect(puzzle.state().dial).toBe(DIAL_MIN);
    expect(puzzle.state().solved).toBe(false);
    expect(puzzle.state().hintLevel).toBe(1);
    expect(puzzle.lastAttempt()).toBeNull();
  });

  it('cannot be retuned or reset after locking', () => {
    const puzzle = createTuningPuzzle();
    puzzle.setDial(44.7);
    puzzle.tune();

    const solved = puzzle.state();
    puzzle.setDial(44.0);
    puzzle.nudge(0.1);
    puzzle.reset();
    puzzle.hint();

    expect(puzzle.state()).toBe(solved);
    expect(puzzle.state().hintLevel).toBe(0);
    expect(puzzle.state().dial).toBe(44.7);
  });

  it('carries a non-empty transmission transcript', () => {
    expect(TUNING_TRANSMISSION.length).toBeGreaterThan(1);
    expect(TUNING_TRANSMISSION.join(' ')).toContain('array');
  });

  it('unsubscribes listeners', () => {
    const puzzle = createTuningPuzzle();
    const listener = vi.fn();
    const unsubscribe = puzzle.subscribe(listener);
    unsubscribe();

    puzzle.setDial(44.7);
    puzzle.tune();

    expect(listener).not.toHaveBeenCalled();
  });
});
