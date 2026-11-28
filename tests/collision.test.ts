import { describe, expect, it } from 'vitest';
import { isBlocked, overlapsCircle, resolveMovement } from '../src/player/collision';
import type { Aabb } from '../src/core/geometry';

const RADIUS = 0.35;

// Wall occupying z = 5.8 .. 6.2 across the width.
const northWall: Aabb = { minX: -6, maxX: 6, minZ: 5.8, maxZ: 6.2 };
// Crate at the origin.
const crate: Aabb = { minX: -0.5, maxX: 0.5, minZ: -0.5, maxZ: 0.5 };

describe('overlapsCircle', () => {
  it('detects a circle touching a box edge', () => {
    expect(overlapsCircle(0, 5.6, RADIUS, northWall)).toBe(true);
  });

  it('allows a circle short of the edge', () => {
    expect(overlapsCircle(0, 5.2, RADIUS, northWall)).toBe(false);
  });
});

describe('resolveMovement', () => {
  it('stops the player before a wall', () => {
    const result = resolveMovement({ x: 0, z: 5.0 }, { x: 0, z: 5.7 }, RADIUS, [northWall]);
    expect(result.z).toBe(5.0);
  });

  it('slides along a wall instead of sticking', () => {
    const result = resolveMovement({ x: 0, z: 5.0 }, { x: 1, z: 5.7 }, RADIUS, [northWall]);
    expect(result.x).toBeCloseTo(1, 6);
    expect(result.z).toBe(5.0);
  });

  it('slides around a corner as far as the radius allows', () => {
    const corner: Aabb = { minX: 1, maxX: 2, minZ: 1, maxZ: 2 };
    const result = resolveMovement({ x: 0.6, z: 0.6 }, { x: 0.8, z: 0.8 }, RADIUS, [corner]);
    // X clears the corner, Z is blocked by the corner's face.
    expect(result.x).toBeCloseTo(0.8, 6);
    expect(result.z).toBeCloseTo(0.6, 6);
  });

  it('never lets a bad start trap the player inside geometry', () => {
    const result = resolveMovement({ x: 0, z: 0 }, { x: 3, z: 3 }, RADIUS, [crate]);
    expect(result).toEqual({ x: 3, z: 3 });
  });

  it('reports blocked state without mutating input', () => {
    const boxes = [crate];
    expect(isBlocked(0, 0, RADIUS, boxes)).toBe(true);
    expect(boxes).toEqual([crate]);
  });
});
