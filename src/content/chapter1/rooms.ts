import { aabbFromCenter, type Aabb } from '../../core/geometry';
import type { Interactable } from '../../interaction/targeting';
import type { EvidenceId } from './evidence';
import type { AudioLogId } from './narrative';
import type { ArchivePuzzleId } from '../../puzzles/archive';
import type { FusePuzzleId } from '../../puzzles/fuse';
import type { TuningPuzzleId } from '../../puzzles/tuning';

export type ZoneId = 'reception' | 'corridor' | 'control';

export interface BoxSpec {
  readonly x: number;
  readonly z: number;
  /** Centre height; omitted for pieces that sit on the floor. */
  readonly y?: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly color: number;
  readonly emissive?: number;
  /** Emission strength for screens, fixtures and wayfinding strips. */
  readonly emissiveIntensity?: number;
  readonly roughness?: number;
  readonly metalness?: number;
  /**
   * false for wall-mounted papers, signs and overhead fixtures. Collision is a
   * flat footprint, so anything not resting on the floor must opt out.
   */
  readonly solid?: boolean;
}

export interface InteractableSpec extends Interactable {
  /** Present when using the object opens a puzzle instead of plain text. */
  readonly puzzle?: FusePuzzleId | TuningPuzzleId | ArchivePuzzleId;
  /** Present when reading the object also files an evidence record. */
  readonly evidenceId?: EvidenceId;
  /** Present when using the object plays a transcript-only audio log. */
  readonly audioLogId?: AudioLogId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

export interface LightSpec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly intensity: number;
  readonly distance: number;
  readonly color: number;
  /** Runs on facility power, so it stays dim until the fuse puzzle is solved. */
  readonly powered?: boolean;
}

const WALL = 0x2f3d4c;
const WALL_DARK = 0x27323f;
export const FLOOR_COLOR = 0x151b22;
const CEILING = 0x0e141b;
const PROP = 0x46596b;
const PROP_DARK = 0x35455a;
const ACCENT = 0xd9b26a;
const COOL_LIGHT = 0xbfd6e6;

/**
 * Reception (south, z 2..10) → corridor (z -6..2) → control room (z -12..-6).
 * Geometry and colliders both come from these specs, so they cannot drift.
 */
export const ROOM_BOXES: readonly BoxSpec[] = [
  // Reception shell.
  { x: -1.5, z: 10, width: 9.4, depth: 0.4, height: 3.2, color: WALL },
  { x: 3, z: 6, width: 0.4, depth: 8.4, height: 3.2, color: WALL },
  { x: -6, z: 6, width: 0.4, depth: 8.4, height: 3.2, color: WALL_DARK },
  { x: -4.6, z: 2, width: 3.2, depth: 0.4, height: 3.2, color: WALL_DARK },
  { x: 1.1, z: 2, width: 4.2, depth: 0.4, height: 3.2, color: WALL_DARK },

  // Corridor shell.
  { x: -3, z: -2, width: 0.4, depth: 8.4, height: 3.2, color: WALL },
  { x: -1, z: -2, width: 0.4, depth: 8.4, height: 3.2, color: WALL },

  // Control room shell.
  { x: -2.5, z: -12, width: 9.4, depth: 0.4, height: 3.2, color: WALL },
  { x: -7, z: -9, width: 0.4, depth: 6.4, height: 3.2, color: WALL_DARK },
  { x: 2, z: -9, width: 0.4, depth: 6.4, height: 3.2, color: WALL },
  { x: -5.1, z: -6, width: 4.2, depth: 0.4, height: 3.2, color: WALL_DARK },
  { x: 0.6, z: -6, width: 3.2, depth: 0.4, height: 3.2, color: WALL_DARK },

  // Ceilings.
  { x: -1.5, z: 6, y: 3.3, width: 9.4, depth: 8.4, height: 0.2, color: CEILING, solid: false },
  { x: -2, z: -2, y: 3.3, width: 2.4, depth: 8.4, height: 0.2, color: CEILING, solid: false },
  { x: -2.5, z: -9, y: 3.3, width: 9.4, depth: 6.4, height: 0.2, color: CEILING, solid: false },

  // Reception props, kept east of the straight spawn-to-corridor route.
  { x: 1, z: 6.2, width: 2.4, depth: 0.9, height: 1.05, color: PROP },
  { x: 2.2, z: 8.2, width: 1.2, depth: 0.6, height: 0.55, color: PROP_DARK },
  { x: -5.2, z: 8.6, width: 0.5, depth: 0.5, height: 1.9, color: PROP_DARK },

  // Reception set dressing: desk equipment, seating and storage.
  { x: 1.5, z: 5.95, y: 1.34, width: 0.62, height: 0.34, depth: 0.06, color: 0x0b1418, emissive: 0x2b8f7e, emissiveIntensity: 0.75, roughness: 0.4, solid: false },
  { x: 1.5, z: 6.0, y: 1.11, width: 0.12, height: 0.12, depth: 0.12, color: PROP_DARK, solid: false },
  { x: 1.5, z: 6.35, y: 1.08, width: 0.5, height: 0.03, depth: 0.16, color: PROP_DARK, solid: false },
  { x: 0.15, z: 6.1, y: 1.42, width: 0.18, height: 0.07, depth: 0.18, color: 0x1a130a, emissive: 0xffcf9e, emissiveIntensity: 1.1, solid: false },
  { x: 0.15, z: 6.1, y: 1.22, width: 0.035, height: 0.33, depth: 0.035, color: PROP_DARK, solid: false },
  // Chair: split into parts, all non-solid so the walk route stays clear.
  { x: 1.5, z: 7.15, y: 0.48, width: 0.52, height: 0.08, depth: 0.52, color: PROP_DARK, solid: false },
  { x: 1.5, z: 7.39, y: 0.84, width: 0.52, height: 0.55, depth: 0.08, color: PROP_DARK, solid: false },
  { x: 1.5, z: 7.15, y: 0.22, width: 0.1, height: 0.44, depth: 0.1, color: 0x24303c, solid: false },
  { x: -5.25, z: 6.4, width: 0.85, depth: 0.55, height: 1.25, color: PROP_DARK, roughness: 0.5, metalness: 0.3 },
  { x: -5.25, z: 6.69, y: 0.92, width: 0.5, height: 0.03, depth: 0.02, color: 0x7d8794, solid: false },
  { x: -5.25, z: 6.69, y: 0.58, width: 0.5, height: 0.03, depth: 0.02, color: 0x7d8794, solid: false },
  { x: -5.3, z: 3.6, width: 0.6, depth: 1.8, height: 0.42, color: PROP_DARK },
  { x: -1.5, z: 9.77, y: 2.35, width: 0.42, height: 0.42, depth: 0.04, color: 0x0d1418, emissive: 0x8fb3c9, emissiveIntensity: 0.3, solid: false },
  // Wall vent: housing plus three slats.
  { x: 2.78, z: 7.0, y: 2.5, width: 0.05, height: 0.55, depth: 0.9, color: 0x0d1418, solid: false },
  { x: 2.75, z: 7.0, y: 2.68, width: 0.04, height: 0.03, depth: 0.78, color: 0x3a4a58, solid: false },
  { x: 2.75, z: 7.0, y: 2.5, width: 0.04, height: 0.03, depth: 0.78, color: 0x3a4a58, solid: false },
  { x: 2.75, z: 7.0, y: 2.32, width: 0.04, height: 0.03, depth: 0.78, color: 0x3a4a58, solid: false },
  { x: 0.6, z: 6.0, y: 0.03, width: 2.8, height: 0.02, depth: 0.06, color: 0x0b1116, solid: false },

  // Baseboards break the large wall planes and ground the room.
  { x: -1.5, z: 9.78, y: 0.07, width: 9.1, height: 0.14, depth: 0.05, color: 0x0c1218, solid: false },
  { x: 2.78, z: 6.0, y: 0.07, width: 0.05, height: 0.14, depth: 7.5, color: 0x0c1218, solid: false },
  { x: -5.78, z: 6.0, y: 0.07, width: 0.05, height: 0.14, depth: 7.5, color: 0x0c1218, solid: false },

  // Corridor overhead cable trays; non-solid because they clear head height.
  { x: -2.85, z: -4.6, y: 2.5, width: 0.25, depth: 2.2, height: 0.35, color: PROP_DARK, solid: false },
  { x: -1.15, z: 0.4, y: 2.4, width: 0.25, depth: 1.4, height: 0.3, color: PROP_DARK, solid: false },

  // Corridor services: conduit, junction box and floor guidance.
  { x: -1.18, z: -2.0, y: 2.2, width: 0.07, depth: 7.4, height: 0.07, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -1.18, z: 1.4, y: 2.0, width: 0.07, depth: 0.07, height: 1.1, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -1.18, z: -5.4, y: 2.0, width: 0.07, depth: 0.07, height: 1.1, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -1.16, z: -0.6, y: 1.5, width: 0.14, depth: 0.4, height: 0.5, color: PROP_DARK, solid: false },
  { x: -2.81, z: -2.4, y: 1.5, width: 0.02, depth: 0.74, height: 0.9, color: 0x161007, emissive: 0x8a6a2a, emissiveIntensity: 0.35, solid: false },
  { x: -2.72, z: -2.0, y: 0.015, width: 0.05, depth: 7.4, height: 0.02, color: 0x0d1a1c, emissive: 0x7fb6c9, emissiveIntensity: 1.1, solid: false },
  { x: -2, z: 1.84, y: 0.02, width: 1.5, depth: 0.08, height: 0.02, color: 0x0d1a1c, emissive: 0xbfd6e6, emissiveIntensity: 0.9, solid: false },
  { x: -2, z: -5.86, y: 0.02, width: 1.5, depth: 0.08, height: 0.02, color: 0x0d1a1c, emissive: 0xbfd6e6, emissiveIntensity: 0.9, solid: false },

  // Control room props.
  { x: -5.4, z: -8.2, width: 2.6, depth: 1, height: 1.15, color: PROP },
  { x: 0.6, z: -10.6, width: 1.8, depth: 0.85, height: 1.25, color: PROP },
  { x: -6.2, z: -11, width: 1, depth: 1, height: 1.4, color: PROP_DARK },
  { x: 1, z: -7.2, width: 0.9, depth: 0.9, height: 0.8, color: PROP_DARK },
  { x: -4.4, z: -10.8, width: 1.2, depth: 0.8, height: 0.75, color: PROP_DARK },

  // Control room set dressing: monitor bank, rack, archive screen, crates.
  { x: -6.2, z: -7.95, y: 1.42, width: 0.5, height: 0.3, depth: 0.05, color: 0x0a1214, emissive: 0x2f9f8a, emissiveIntensity: 0.7, roughness: 0.4, solid: false },
  { x: -4.6, z: -7.95, y: 1.42, width: 0.5, height: 0.3, depth: 0.05, color: 0x0a1214, emissive: 0xd9b26a, emissiveIntensity: 0.55, roughness: 0.4, solid: false },
  { x: -6.3, z: -10.1, width: 0.7, depth: 0.9, height: 1.9, color: PROP_DARK, roughness: 0.5, metalness: 0.25 },
  { x: -6.42, z: -9.63, y: 1.12, width: 0.05, height: 0.025, depth: 0.03, color: 0x0a1414, emissive: 0x6fe0c0, emissiveIntensity: 1.4, solid: false },
  { x: -6.42, z: -9.63, y: 1.32, width: 0.05, height: 0.025, depth: 0.03, color: 0x0a1414, emissive: 0x6fe0c0, emissiveIntensity: 1.4, solid: false },
  { x: -6.42, z: -9.63, y: 1.52, width: 0.05, height: 0.025, depth: 0.03, color: 0x0a1414, emissive: 0xd9b26a, emissiveIntensity: 1.2, solid: false },
  { x: 0.6, z: -10.72, y: 1.58, width: 0.9, height: 0.45, depth: 0.05, color: 0x0a1214, emissive: 0xd9b26a, emissiveIntensity: 0.5, roughness: 0.4, solid: false },
  { x: 0.6, z: -10.2, y: 1.29, width: 0.5, height: 0.03, depth: 0.16, color: PROP_DARK, solid: false },
  { x: 1.2, z: -9.9, y: 0.48, width: 0.5, height: 0.08, depth: 0.5, color: PROP_DARK, solid: false },
  { x: 1.2, z: -9.66, y: 0.84, width: 0.5, height: 0.55, depth: 0.08, color: PROP_DARK, solid: false },
  { x: 1.2, z: -9.9, y: 0.22, width: 0.1, height: 0.44, depth: 0.1, color: 0x24303c, solid: false },
  { x: -6.79, z: -8.6, y: 2.0, width: 0.04, height: 0.9, depth: 1.4, color: 0x0c171a, emissive: 0x4f8f9f, emissiveIntensity: 0.3, solid: false },
  { x: -2.5, z: -10.6, y: 2.75, width: 4.0, height: 0.08, depth: 0.08, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -2.5, z: -7.4, y: 2.75, width: 3.2, height: 0.08, depth: 0.08, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -2, z: -8.2, y: 0.015, width: 0.05, depth: 3.4, height: 0.02, color: 0x0d1a1c, emissive: 0x7fb6c9, emissiveIntensity: 1.1, solid: false },
  { x: -2, z: -6.16, y: 0.02, width: 1.4, depth: 0.08, height: 0.02, color: 0x0d1a1c, emissive: 0xbfd6e6, emissiveIntensity: 0.9, solid: false },
  { x: 1.45, z: -8.5, width: 0.65, depth: 0.65, height: 0.55, color: PROP_DARK },
  { x: 1.4, z: -9.2, width: 0.5, depth: 0.5, height: 0.38, color: 0x24303c },
  { x: -2.5, z: -11.78, y: 0.07, width: 9.1, height: 0.14, depth: 0.05, color: 0x0c1218, solid: false },
  { x: 1.78, z: -9.0, y: 0.07, width: 0.05, height: 0.14, depth: 6.1, color: 0x0c1218, solid: false },
  { x: -6.78, z: -9.0, y: 0.07, width: 0.05, height: 0.14, depth: 6.1, color: 0x0c1218, solid: false },

  // Wayfinding strips above both corridor mouths.
  { x: -2, z: 1.85, y: 2.6, width: 1.6, depth: 0.06, height: 0.22, color: 0x0d1a1c, emissive: COOL_LIGHT, emissiveIntensity: 1.5, solid: false },
  { x: -2, z: -5.85, y: 2.6, width: 1.6, depth: 0.06, height: 0.22, color: 0x0d1a1c, emissive: COOL_LIGHT, emissiveIntensity: 1.5, solid: false },

  // Ceiling fixtures; the visible partner of each room light. Their emission is
  // capped so the point light does not clip the fixture to pure white.
  { x: -1.5, z: 6.5, y: 3.1, width: 2.4, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, emissiveIntensity: 0.4, solid: false },
  { x: -2, z: 0.5, y: 3.1, width: 0.7, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, emissiveIntensity: 0.4, solid: false },
  { x: -2, z: -4.2, y: 3.1, width: 0.7, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, emissiveIntensity: 0.4, solid: false },
  { x: -2.5, z: -9, y: 3.1, width: 2.4, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, emissiveIntensity: 0.4, solid: false },
];

/** Flat footprints only; non-solid pieces are decorative or overhead. */
export function collidersFor(boxes: readonly BoxSpec[] = ROOM_BOXES): Aabb[] {
  return boxes
    .filter((box) => box.solid !== false)
    .map((box) => aabbFromCenter(box.x, box.z, box.width, box.depth));
}

/** Light positions follow the fixtures, so the room never glows from nowhere. */
export const ROOM_LIGHTS: readonly LightSpec[] = [
  { x: -1.5, y: 2.6, z: 6.5, intensity: 12, distance: 13, color: 0xd6e6f2 },
  { x: 1, y: 1.45, z: 6.2, intensity: 2.6, distance: 4.2, color: 0xffcf9e },
  { x: 2.3, y: 2.1, z: 7.2, intensity: 3, distance: 4.5, color: 0xffd7b0 },
  { x: -2, y: 2.55, z: 0.5, intensity: 7, distance: 7.5, color: 0xbcd4e4, powered: true },
  { x: -2, y: 2.55, z: -4.2, intensity: 7, distance: 7.5, color: 0xbcd4e4, powered: true },
  { x: -2.5, y: 2.65, z: -9, intensity: 18, distance: 14, color: 0xc2d8e8 },
  { x: -5.4, y: 1.5, z: -8, intensity: 3.6, distance: 4.5, color: 0x6fe0c0 },
  { x: -6.1, y: 1.7, z: -10, intensity: 2.4, distance: 3.6, color: 0x4fbfa8 },
];

/**
 * Inspectable content for M4. Every one is drawn with the same warm marker
 * material so the player learns a single visual language for "this is readable".
 * Text lives here, not in the renderer.
 */
export const INTERACTABLES: readonly InteractableSpec[] = [
  {
    id: 'reception-signin',
    label: 'Sign-in sheet',
    evidenceId: 'ev-signin-sheet',
    details: [
      'The last line is dated 14 March, two days before the station went quiet.',
      'The name is smudged, but the time is legible: 23:40, forty minutes after the final transmission.',
    ],
    x: 0.9, y: 1.08, z: 6.1, width: 0.6, height: 0.05, depth: 0.42,
  },
  {
    id: 'reception-closure-notice',
    label: 'Closure notice',
    evidenceId: 'ev-closure-notice',
    details: [
      '"Station 09 is scheduled for decommissioning. All transmissions cease at 23:00."',
      'The date has been written over twice. The newest ink is still glossy.',
    ],
    x: 2.75, y: 1.55, z: 7.4, width: 0.06, height: 0.6, depth: 0.45,
  },
  {
    id: 'reception-recorder',
    label: 'Reception recorder',
    audioLogId: 'audio-reception-2341',
    details: [],
    x: 1.55, y: 1.16, z: 6.35, width: 0.32, height: 0.16, depth: 0.24,
  },
  {
    id: 'corridor-fuse-panel',
    label: 'Fuse panel',
    puzzle: 'fuse-routing',
    details: [
      'Three of the six breakers are tripped. The fourth slot is empty.',
      'A hand-written label under the empty slot reads: DO NOT RESTORE THE ARRAY.',
    ],
    x: -2.75, y: 1.5, z: -2.4, width: 0.1, height: 0.7, depth: 0.55,
  },
  {
    id: 'control-receiver',
    label: 'Receiver console',
    puzzle: 'frequency-tuning',
    details: [
      'The carrier is still warm. The dial has drifted off the band since the power died.',
      'The input cable is cut cleanly, not unplugged. Someone wanted it to receive only.',
    ],
    x: -5.4, y: 1.2, z: -8.2, width: 2.2, height: 0.1, depth: 0.7,
  },
  {
    id: 'control-archive-terminal',
    label: 'Archive terminal',
    puzzle: 'archive-match',
    details: [
      'The archive index lists logged transmissions by header time and band.',
      'A maintenance line repeats beneath it: "Signal archive locked after 23:12."',
    ],
    x: 0.6, y: 1.3, z: -10.6, width: 1.4, height: 0.08, depth: 0.6,
  },
  {
    id: 'control-recorder',
    label: 'Array control recorder',
    audioLogId: 'audio-control-2316',
    details: [],
    x: 1, y: 0.92, z: -7.2, width: 0.32, height: 0.16, depth: 0.24,
  },
  {
    id: 'control-maintenance-note',
    label: 'Maintenance note',
    evidenceId: 'ev-maintenance-note',
    details: [
      '"If the array comes back on its own, do not answer it."',
      'A pencilled service line below it: "Array carrier 44.700 MHz. Drift tolerance ±0.050."',
      'The handwriting matches the entry on the reception sign-in sheet.',
    ],
    x: -6.75, y: 1.4, z: -9.4, width: 0.06, height: 0.5, depth: 0.38,
  },
];

export const SPAWN = { x: -2, z: 8.8, yaw: 0 } as const;

export const ACCENT_COLOR = ACCENT;

/** Zone by depth only; the corridor is too narrow to reach any other room. */
export function zoneAt(_x: number, z: number): ZoneId {
  if (z >= 2) return 'reception';
  if (z >= -6) return 'corridor';
  return 'control';
}

export const FLOOR = { x: -2, z: -1, width: 10, depth: 22 } as const;
