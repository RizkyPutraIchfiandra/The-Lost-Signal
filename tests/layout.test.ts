import { describe, expect, it } from 'vitest';
import {
  INTERACTABLES,
  ROOM_BOXES,
  SPAWN,
  collidersFor,
  zoneAt,
} from '../src/content/chapter1/rooms';
import { MODEL_SIZES, PROPS, propColliders, propFootprint } from '../src/content/chapter1/props';
import type { Aabb, Vec2 } from '../src/core/geometry';
import { isBlocked } from '../src/player/collision';
import { PLAYER_RADIUS } from '../src/player/config';

const RADIUS = PLAYER_RADIUS;
// Solid furniture models block the player exactly like solid boxes.
const colliders: readonly Aabb[] = [...collidersFor(ROOM_BOXES), ...propColliders()];

const STEP = 0.1;
// Covers the reception, corridor, control room and both annexes.
const MIN_X = -8.7;
const MAX_X = 10.1;
const MIN_Z = -15.4;
const MAX_Z = 12.6;
const COLS = Math.round((MAX_X - MIN_X) / STEP) + 1;
const ROWS = Math.round((MAX_Z - MIN_Z) / STEP) + 1;

function toIndex(x: number, z: number): number {
  const ix = Math.round((x - MIN_X) / STEP);
  const iz = Math.round((z - MIN_Z) / STEP);
  return iz * COLS + ix;
}

function cellX(index: number): number {
  return MIN_X + (index % COLS) * STEP;
}

function cellZ(index: number): number {
  return MIN_Z + Math.floor(index / COLS) * STEP;
}

/** Flood fill over the walk plane, using the real collision test. */
function walkableFrom(start: Vec2): Uint8Array {
  const visited = new Uint8Array(COLS * ROWS);
  const queue: number[] = [];

  if (isBlocked(start.x, start.z, RADIUS, colliders)) {
    throw new Error(`spawn ${start.x},${start.z} is blocked`);
  }

  const first = toIndex(start.x, start.z);
  visited[first] = 1;
  queue.push(first);

  for (let head = 0; head < queue.length; head += 1) {
    const current = queue[head];
    if (current === undefined) continue;
    const x = cellX(current);
    const z = cellZ(current);
    const neighbours: readonly (readonly [number, number])[] = [
      [x + STEP, z],
      [x - STEP, z],
      [x, z + STEP],
      [x, z - STEP],
    ];
    for (const [nx, nz] of neighbours) {
      if (nx < MIN_X || nx > MAX_X || nz < MIN_Z || nz > MAX_Z) continue;
      const next = toIndex(nx, nz);
      if (visited[next] === 1) continue;
      if (isBlocked(nx, nz, RADIUS, colliders)) continue;
      visited[next] = 1;
      queue.push(next);
    }
  }

  return visited;
}

const visited = walkableFrom(SPAWN);

function nearestWalkableDistance(target: Vec2): number {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 0; index < visited.length; index += 1) {
    if (visited[index] !== 1) continue;
    const distance = Math.hypot(cellX(index) - target.x, cellZ(index) - target.z);
    if (distance < best) best = distance;
  }
  return best;
}

describe('chapter 1 layout', () => {
  it('places every solid box on the floor so flat collision stays honest', () => {
    for (const box of ROOM_BOXES) {
      if (box.solid === false) continue;
      const bottom = (box.y ?? box.height / 2) - box.height / 2;
      expect(bottom).toBeLessThanOrEqual(0.001);
    }
  });

  it('excludes decorative and overhead pieces from collision', () => {
    expect(colliders.length).toBeLessThan(ROOM_BOXES.length);
    expect(colliders.length).toBeGreaterThan(10);
  });

  it('connects reception, corridor and control room from the spawn', () => {
    expect(nearestWalkableDistance({ x: SPAWN.x, z: SPAWN.z })).toBeLessThanOrEqual(STEP);
    expect(nearestWalkableDistance({ x: -2, z: 0 })).toBeLessThanOrEqual(0.15);
    expect(nearestWalkableDistance({ x: -2.5, z: -9 })).toBeLessThanOrEqual(0.15);
  });

  it('reaches both annexes through their doorways', () => {
    // Deep inside each room, not just the threshold.
    expect(nearestWalkableDistance({ x: -5.7, z: -2.1 })).toBeLessThanOrEqual(0.6);
    expect(nearestWalkableDistance({ x: 7.4, z: -11.4 })).toBeLessThanOrEqual(0.6);
  });

  it('keeps every interactable within reach of a walkable spot', () => {
    for (const item of INTERACTABLES) {
      const distance = nearestWalkableDistance({ x: item.x, z: item.z });
      expect(distance, item.id).toBeLessThanOrEqual(2);
    }
  });

  it('does not embed an interactable inside solid geometry', () => {
    for (const item of INTERACTABLES) {
      const itemBottom = item.y - item.height / 2;
      const itemTop = item.y + item.height / 2;
      const itemMinX = item.x - item.width / 2;
      const itemMaxX = item.x + item.width / 2;
      const itemMinZ = item.z - item.depth / 2;
      const itemMaxZ = item.z + item.depth / 2;

      for (const box of ROOM_BOXES) {
        if (box.solid === false) continue;
        const boxBottom = (box.y ?? box.height / 2) - box.height / 2;
        const boxTop = boxBottom + box.height;
        const boxMinX = box.x - box.width / 2;
        const boxMaxX = box.x + box.width / 2;
        const boxMinZ = box.z - box.depth / 2;
        const boxMaxZ = box.z + box.depth / 2;

        const overlap =
          itemMinX < boxMaxX &&
          itemMaxX > boxMinX &&
          itemMinZ < boxMaxZ &&
          itemMaxZ > boxMinZ &&
          itemBottom < boxTop &&
          itemTop > boxBottom;
        expect(overlap, `${item.id} intersects a solid box`).toBe(false);
      }
    }
  });

  it('keeps every floor prop inside a room, clear of every interactable', () => {
    for (const prop of PROPS) {
      const { width, depth } = propFootprint(prop);
      // Inside the walk-test bounds, i.e. not lost outside the facility.
      expect(prop.x - width / 2, prop.model).toBeGreaterThan(MIN_X);
      expect(prop.x + width / 2, prop.model).toBeLessThan(MAX_X);
      expect(prop.z - depth / 2, prop.model).toBeGreaterThan(MIN_Z);
      expect(prop.z + depth / 2, prop.model).toBeLessThan(MAX_Z);
      if (prop.solid !== true) continue;
      for (const item of INTERACTABLES) {
        const overlap =
          Math.abs(prop.x - item.x) < (width + item.width) / 2 &&
          Math.abs(prop.z - item.z) < (depth + item.depth) / 2 &&
          // A clue resting on top of the furniture (a recorder on a desk) is fine.
          item.y - item.height / 2 < MODEL_SIZES[prop.model][1] - 0.01;
        expect(overlap, `${prop.model} covers ${item.id}`).toBe(false);
      }
    }
  });

  it('never lets two props, or a prop and a fixture, occupy the same space', () => {
    // Touching is fine (a box stacked on a box, a lamp on a counter); a few
    // millimetres of overlap is modelling noise, more is a visible clash.
    const SLACK = 0.02;
    interface Box3 {
      readonly name: string;
      readonly min: readonly [number, number, number];
      readonly max: readonly [number, number, number];
    }
    const propBoxes: Box3[] = PROPS.map((prop, index) => {
      const { width, depth } = propFootprint(prop);
      const y = prop.y ?? 0;
      return {
        name: `${prop.model}#${index}`,
        min: [prop.x - width / 2, y, prop.z - depth / 2],
        max: [prop.x + width / 2, y + MODEL_SIZES[prop.model][1], prop.z + depth / 2],
      };
    });
    const fixtureBoxes: Box3[] = ROOM_BOXES.map((box, index) => {
      const bottom = (box.y ?? box.height / 2) - box.height / 2;
      return {
        name: `box#${index}@${box.x},${box.z}`,
        min: [box.x - box.width / 2, bottom, box.z - box.depth / 2],
        max: [box.x + box.width / 2, bottom + box.height, box.z + box.depth / 2],
      };
    });
    const clash = (a: Box3, b: Box3): boolean =>
      [0, 1, 2].every(
        (axis) =>
          Math.min(a.max[axis] ?? 0, b.max[axis] ?? 0) - Math.max(a.min[axis] ?? 0, b.min[axis] ?? 0) >
          SLACK,
      );
    const clashes: string[] = [];
    propBoxes.forEach((a, index) => {
      for (const b of propBoxes.slice(index + 1)) if (clash(a, b)) clashes.push(`${a.name} x ${b.name}`);
      for (const b of fixtureBoxes) if (clash(a, b)) clashes.push(`${a.name} x ${b.name}`);
    });
    expect(clashes).toEqual([]);
  });

  it('attaches the fuse puzzle to exactly one panel, in the corridor', () => {
    const puzzles = INTERACTABLES.filter((item) => item.puzzle === 'fuse-routing');
    expect(puzzles.map((item) => item.id)).toEqual(['corridor-fuse-panel']);
    expect(zoneAt(puzzles[0]?.x ?? 0, puzzles[0]?.z ?? 0)).toBe('corridor');
  });

  it('attaches the tuning puzzle to the receiver, in the control room', () => {
    const puzzles = INTERACTABLES.filter((item) => item.puzzle === 'frequency-tuning');
    expect(puzzles.map((item) => item.id)).toEqual(['control-receiver']);
    expect(zoneAt(puzzles[0]?.x ?? 0, puzzles[0]?.z ?? 0)).toBe('control');
  });

  it('attaches the archive puzzle to the terminal, in the control room', () => {
    const puzzles = INTERACTABLES.filter((item) => item.puzzle === 'archive-match');
    expect(puzzles.map((item) => item.id)).toEqual(['control-archive-terminal']);
    expect(zoneAt(puzzles[0]?.x ?? 0, puzzles[0]?.z ?? 0)).toBe('control');
    expect(puzzles[0]?.details.join(' ')).toContain('23:12');
  });

  it('puts the carrier figure in a readable control room clue', () => {
    const clue = INTERACTABLES.find((item) =>
      item.details.some((line) => line.includes('44.700')),
    );
    expect(clue).toBeDefined();
    expect(zoneAt(clue?.x ?? 0, clue?.z ?? 0)).toBe('control');
    // The answer cannot live only inside the puzzle panel.
    expect(clue?.puzzle).toBeUndefined();
  });

  it('reports zones by depth, with the spawn in reception', () => {
    expect(zoneAt(SPAWN.x, SPAWN.z)).toBe('reception');
    expect(zoneAt(-2, 0)).toBe('corridor');
    expect(zoneAt(-2.5, -9)).toBe('control');
    expect(zoneAt(0, 2)).toBe('reception');
    expect(zoneAt(0, -6)).toBe('corridor');
  });
});
