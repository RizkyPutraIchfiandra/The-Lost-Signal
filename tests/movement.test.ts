import { describe, expect, it } from 'vitest';
import { applyLookDelta, clampPitch, moveVector, stepPosition } from '../src/player/movement';
import { PITCH_LIMIT } from '../src/player/config';

describe('moveVector', () => {
  it('keeps cardinal input unchanged', () => {
    expect(moveVector(1, 0)).toEqual({ forward: 1, right: 0 });
    expect(moveVector(0, -1)).toEqual({ forward: 0, right: -1 });
  });

  it('normalises diagonal input so it is not faster', () => {
    const diagonal = moveVector(1, 1);
    expect(Math.hypot(diagonal.forward, diagonal.right)).toBeCloseTo(1, 6);
  });

  it('returns zero for no input', () => {
    expect(moveVector(0, 0)).toEqual({ forward: 0, right: 0 });
  });
});

describe('stepPosition', () => {
  const origin = { x: 0, z: 0 };

  it('walks towards -Z when facing forward at yaw 0', () => {
    const next = stepPosition(origin, 0, { forward: 1, right: 0 }, 3, 0.5);
    expect(next.x).toBeCloseTo(0, 6);
    expect(next.z).toBeCloseTo(-1.5, 6);
  });

  it('turns the movement vector with yaw', () => {
    const next = stepPosition(origin, Math.PI / 2, { forward: 1, right: 0 }, 3, 0.5);
    expect(next.x).toBeCloseTo(-1.5, 6);
    expect(next.z).toBeCloseTo(0, 6);
  });

  it('strafes to +X at yaw 0', () => {
    const next = stepPosition(origin, 0, { forward: 0, right: 1 }, 3, 0.5);
    expect(next.x).toBeCloseTo(1.5, 6);
    expect(next.z).toBeCloseTo(0, 6);
  });

  it('covers the same distance diagonally as straight', () => {
    const straight = stepPosition(origin, 0, { forward: 1, right: 0 }, 3, 0.25);
    const diagonal = stepPosition(origin, 0, moveVector(1, 1), 3, 0.25);
    const straightDistance = Math.hypot(straight.x, straight.z);
    const diagonalDistance = Math.hypot(diagonal.x, diagonal.z);
    expect(diagonalDistance).toBeCloseTo(straightDistance, 6);
  });

  it('scales with delta time', () => {
    const half = stepPosition(origin, 0, { forward: 1, right: 0 }, 3, 0.1);
    const full = stepPosition(origin, 0, { forward: 1, right: 0 }, 3, 0.2);
    expect(full.z).toBeCloseTo(half.z * 2, 6);
  });
});

describe('applyLookDelta', () => {
  it('clamps pitch to the configured limit', () => {
    const looking = applyLookDelta({ yaw: 0, pitch: 0 }, 0, -100000, 0.002);
    expect(looking.pitch).toBeCloseTo(PITCH_LIMIT, 6);
    expect(clampPitch(-99)).toBe(-PITCH_LIMIT);
  });

  it('keeps yaw wrapped into one turn', () => {
    let look = { yaw: 0, pitch: 0 };
    for (let i = 0; i < 400; i += 1) look = applyLookDelta(look, 500, 0, 0.002);
    expect(Math.abs(look.yaw)).toBeLessThanOrEqual(Math.PI + 1e-9);
  });

  it('inverts mouse X into a left turn', () => {
    const look = applyLookDelta({ yaw: 0, pitch: 0 }, 100, 0, 0.01);
    expect(look.yaw).toBeCloseTo(-1, 6);
  });
});
