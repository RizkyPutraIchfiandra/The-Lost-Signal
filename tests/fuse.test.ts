import { describe, expect, it, vi } from 'vitest';
import {
  createFusePuzzle,
  FUSE_PUZZLE_ID,
  FUSE_RATINGS,
  fuseFor,
  initialState,
  nextFuse,
  validateWiring,
  type CircuitId,
  type FusePuzzle,
  type FuseRating,
  type Wiring,
} from '../src/puzzles/fuse';

function wired(values: Readonly<Record<CircuitId, FuseRating>>): Wiring {
  return values;
}

function setFuse(puzzle: FusePuzzle, circuit: CircuitId, rating: FuseRating): void {
  for (let guard = 0; guard < FUSE_RATINGS.length; guard += 1) {
    if (puzzle.state().wiring[circuit] === rating) return;
    puzzle.cycle(circuit);
  }
  throw new Error(`could not set ${circuit} to ${rating}`);
}

describe('fuse ratings', () => {
  it('picks the smallest rating that covers the draw', () => {
    expect(fuseFor(3.5)).toBe(5);
    expect(fuseFor(11)).toBe(15);
    expect(fuseFor(24)).toBe(30);
  });

  it('accepts a draw exactly equal to a rating', () => {
    expect(fuseFor(5)).toBe(5);
    expect(fuseFor(15)).toBe(15);
    expect(fuseFor(30)).toBe(30);
  });

  it('cycles through ratings and wraps', () => {
    expect(nextFuse(5)).toBe(15);
    expect(nextFuse(15)).toBe(30);
    expect(nextFuse(30)).toBe(5);
  });
});

describe('validateWiring', () => {
  it('solves the documented wiring', () => {
    const result = validateWiring(wired({ lights: 5, vent: 15, receiver: 30 }));
    expect(result.solved).toBe(true);
    expect(result.checks.map((check) => check.verdict)).toEqual(['ok', 'ok', 'ok']);
  });

  it('reports a blown fuse when the rating is below the draw', () => {
    const result = validateWiring(wired({ lights: 5, vent: 5, receiver: 30 }));
    expect(result.solved).toBe(false);
    expect(result.checks.map((check) => check.verdict)).toEqual(['ok', 'blown', 'ok']);
  });

  it('reports an oversized fuse as unprotected', () => {
    const result = validateWiring(wired({ lights: 15, vent: 15, receiver: 30 }));
    expect(result.solved).toBe(false);
    expect(result.checks.map((check) => check.verdict)).toEqual(['unprotected', 'ok', 'ok']);
  });
});

describe('fuse puzzle session', () => {
  it('starts unsolved on the oversized default wiring', () => {
    const puzzle = createFusePuzzle();
    expect(puzzle.puzzleId).toBe(FUSE_PUZZLE_ID);
    expect(puzzle.state()).toEqual(initialState());
    expect(puzzle.state().solved).toBe(false);
    expect(puzzle.attempt()).toBeNull();
  });

  it('keeps state immutable when cycling a fuse', () => {
    const puzzle = createFusePuzzle();
    const before = puzzle.state();
    const wiringBefore = before.wiring;
    puzzle.cycle('vent');
    expect(before.wiring).toBe(wiringBefore);
    expect(before.wiring.vent).toBe(30);
    expect(puzzle.state().wiring.vent).toBe(5);
  });

  it('emits exactly one typed solved event', () => {
    const puzzle = createFusePuzzle();
    const listener = vi.fn();
    puzzle.subscribe(listener);

    setFuse(puzzle, 'lights', 5);
    setFuse(puzzle, 'vent', 5);
    expect(puzzle.energize().solved).toBe(false);
    expect(listener).not.toHaveBeenCalled();

    setFuse(puzzle, 'vent', 15);
    expect(puzzle.energize().solved).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ type: 'solved', puzzleId: FUSE_PUZZLE_ID });

    puzzle.energize();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('lets the listener see the solved state', () => {
    const puzzle = createFusePuzzle();
    let solvedWhenNotified = false;
    puzzle.subscribe(() => {
      solvedWhenNotified = puzzle.state().solved;
    });

    setFuse(puzzle, 'lights', 5);
    setFuse(puzzle, 'vent', 15);
    puzzle.energize();

    expect(solvedWhenNotified).toBe(true);
  });

  it('resets a failed attempt and still allows solving afterwards', () => {
    const puzzle = createFusePuzzle();
    expect(puzzle.energize().solved).toBe(false);
    expect(puzzle.attempt()?.solved).toBe(false);

    puzzle.cycle('lights');
    puzzle.reset();

    expect(puzzle.state()).toEqual(initialState());
    expect(puzzle.attempt()).toBeNull();

    setFuse(puzzle, 'lights', 5);
    setFuse(puzzle, 'vent', 15);
    expect(puzzle.energize().solved).toBe(true);
  });

  it('cannot be rewired or reset back to unsolved after solving', () => {
    const puzzle = createFusePuzzle();
    setFuse(puzzle, 'lights', 5);
    setFuse(puzzle, 'vent', 15);
    puzzle.energize();

    const solved = puzzle.state();
    puzzle.cycle('lights');
    puzzle.reset();

    expect(puzzle.state()).toBe(solved);
    expect(puzzle.state().wiring.lights).toBe(5);
  });

  it('unsubscribes listeners', () => {
    const puzzle = createFusePuzzle();
    const listener = vi.fn();
    const unsubscribe = puzzle.subscribe(listener);
    unsubscribe();

    setFuse(puzzle, 'lights', 5);
    setFuse(puzzle, 'vent', 15);
    puzzle.energize();

    expect(listener).not.toHaveBeenCalled();
  });
});
