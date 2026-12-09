import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { INTERACTABLES } from '../src/content/chapter1/rooms';
import type { Vec2 } from '../src/core/geometry';
import {
  INTERACT_RANGE,
  promptFor,
  resolveTarget,
  type Interactable,
  type RayPick,
} from '../src/interaction/targeting';
import { EYE_HEIGHT } from '../src/player/config';
import { applyCamera, createCamera } from '../src/rendering/camera';
import { createWorld } from '../src/rendering/world';

const catalog: readonly Interactable[] = [
  { id: 'sheet', label: 'Sign-in sheet', details: ['a'] },
  { id: 'note', label: 'Maintenance note', details: ['b'] },
];

function pick(interactableId: string | null, distance: number): RayPick {
  return { interactableId, distance };
}

describe('resolveTarget', () => {
  it('accepts the nearest interactable inside range', () => {
    expect(resolveTarget([pick('sheet', 1.2)], INTERACT_RANGE, catalog)?.id).toBe('sheet');
  });

  it('accepts a target exactly at the range limit', () => {
    expect(resolveTarget([pick('sheet', INTERACT_RANGE)], INTERACT_RANGE, catalog)?.id).toBe('sheet');
  });

  it('rejects a target beyond the range', () => {
    expect(resolveTarget([pick('sheet', INTERACT_RANGE + 0.01)], INTERACT_RANGE, catalog)).toBeNull();
  });

  it('rejects scenery in front of a clue, so walls block the prompt', () => {
    expect(
      resolveTarget([pick(null, 0.8), pick('sheet', 1.6)], INTERACT_RANGE, catalog),
    ).toBeNull();
  });

  it('switches to whichever clue is nearest when the view moves', () => {
    const before = resolveTarget([pick('sheet', 1.1), pick('note', 1.8)], INTERACT_RANGE, catalog);
    const after = resolveTarget([pick('note', 0.9), pick('sheet', 1.7)], INTERACT_RANGE, catalog);
    expect(before?.id).toBe('sheet');
    expect(after?.id).toBe('note');
  });

  it('rejects unknown ids and an empty ray', () => {
    expect(resolveTarget([pick('gone', 1)], INTERACT_RANGE, catalog)).toBeNull();
    expect(resolveTarget([], INTERACT_RANGE, catalog)).toBeNull();
  });
});

describe('promptFor', () => {
  it('is absent without a target', () => {
    expect(promptFor(null)).toBeNull();
  });

  it('names the targeted object and its key', () => {
    expect(promptFor(catalog[0] ?? null)).toBe('E — Inspect Sign-in sheet');
  });

  it('takes a verb so a puzzle panel does not advertise inspection', () => {
    expect(promptFor(catalog[0] ?? null, 'Use')).toBe('E — Use Sign-in sheet');
  });
});

/** One standing spot per clue, within reach and with a clear line of sight. */
const PROBES: Record<string, Vec2> = {
  'reception-signin': { x: 0.9, z: 7.3 },
  'reception-closure-notice': { x: 4.6, z: 8.0 },
  'reception-recorder': { x: 1.5, z: 7.2 },
  'corridor-fuse-panel': { x: -2.05, z: -2.4 },
  'control-receiver': { x: -5.4, z: -6.9 },
  'control-archive-terminal': { x: 0.6, z: -9.4 },
  'control-recorder': { x: 1, z: -7.9 },
  'control-maintenance-note': { x: -5.6, z: -9.4 },
};

describe('camera raycast against the chapter 1 scene', () => {
  it('has a probe for every interactable', () => {
    expect(Object.keys(PROBES).sort()).toEqual(INTERACTABLES.map((item) => item.id).sort());
  });

  it('targets every clue from its probe point', () => {
    const world = createWorld();
    const camera = createCamera();
    try {
      for (const item of INTERACTABLES) {
        const probe = PROBES[item.id];
        expect(probe, item.id).toBeDefined();
        if (probe === undefined) continue;

        camera.position.set(probe.x, EYE_HEIGHT, probe.z);
        camera.lookAt(new THREE.Vector3(item.x, item.y, item.z));
        camera.updateMatrixWorld(true);

        const found = resolveTarget(world.raycast(camera), INTERACT_RANGE, INTERACTABLES);
        expect(found?.id, item.id).toBe(item.id);
      }
    } finally {
      world.dispose();
    }
  });

  it('uses the camera pose set this frame, without waiting for a render', () => {
    const world = createWorld();
    const camera = createCamera();
    try {
      // Same path as the runtime: applyCamera writes position/rotation only.
      applyCamera(camera, { x: 0.9, z: 7.3 }, 0, Math.atan2(1.08 - EYE_HEIGHT, 1.2), EYE_HEIGHT);

      const found = resolveTarget(world.raycast(camera), INTERACT_RANGE, INTERACTABLES);
      expect(found?.id).toBe('reception-signin');
    } finally {
      world.dispose();
    }
  });

  it('reports no target when the camera faces plain scenery', () => {
    const world = createWorld();
    const camera = createCamera();
    try {
      // Reception north wall, well inside range, with no clue in the way.
      camera.position.set(1, EYE_HEIGHT, 9);
      camera.lookAt(new THREE.Vector3(1, EYE_HEIGHT, 10));
      camera.updateMatrixWorld(true);

      const picks = world.raycast(camera);
      expect(picks[0]?.interactableId).toBeNull();
      expect(resolveTarget(picks, INTERACT_RANGE, INTERACTABLES)).toBeNull();
    } finally {
      world.dispose();
    }
  });
});
