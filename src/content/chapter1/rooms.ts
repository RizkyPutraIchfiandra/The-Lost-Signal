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

const WALL = 0x1f2833;
const WALL_DARK = 0x1a222c;
export const FLOOR_COLOR = 0x151b22;
const CEILING = 0x0e141b;
const PROP = 0x3a4a58;
const PROP_DARK = 0x2b3846;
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

  // Corridor overhead cable trays; non-solid because they clear head height.
  { x: -2.85, z: -4.6, y: 2.5, width: 0.25, depth: 2.2, height: 0.35, color: PROP_DARK, solid: false },
  { x: -1.15, z: 0.4, y: 2.4, width: 0.25, depth: 1.4, height: 0.3, color: PROP_DARK, solid: false },

  // Control room props.
  { x: -5.4, z: -8.2, width: 2.6, depth: 1, height: 1.15, color: PROP },
  { x: 0.6, z: -10.6, width: 1.8, depth: 0.85, height: 1.25, color: PROP },
  { x: -6.2, z: -11, width: 1, depth: 1, height: 1.4, color: PROP_DARK },
  { x: 1, z: -7.2, width: 0.9, depth: 0.9, height: 0.8, color: PROP_DARK },
  { x: -4.4, z: -10.8, width: 1.2, depth: 0.8, height: 0.75, color: PROP_DARK },

  // Wayfinding strips above both corridor mouths.
  { x: -2, z: 1.85, y: 2.6, width: 1.6, depth: 0.06, height: 0.22, color: 0x0d1a1c, emissive: COOL_LIGHT, solid: false },
  { x: -2, z: -5.85, y: 2.6, width: 1.6, depth: 0.06, height: 0.22, color: 0x0d1a1c, emissive: COOL_LIGHT, solid: false },

  // Ceiling fixtures; the visible partner of each room light.
  { x: -1.5, z: 6.5, y: 3.1, width: 2.4, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, solid: false },
  { x: -2, z: 0.5, y: 3.1, width: 0.7, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, solid: false },
  { x: -2, z: -4.2, y: 3.1, width: 0.7, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, solid: false },
  { x: -2.5, z: -9, y: 3.1, width: 2.4, depth: 1.2, height: 0.06, color: 0x101a22, emissive: COOL_LIGHT, solid: false },
];

/** Flat footprints only; non-solid pieces are decorative or overhead. */
export function collidersFor(boxes: readonly BoxSpec[] = ROOM_BOXES): Aabb[] {
  return boxes
    .filter((box) => box.solid !== false)
    .map((box) => aabbFromCenter(box.x, box.z, box.width, box.depth));
}

/** Light positions follow the fixtures, so the room never glows from nowhere. */
export const ROOM_LIGHTS: readonly LightSpec[] = [
  { x: -1.5, y: 2.85, z: 6.5, intensity: 34, distance: 18, color: 0xd6e6f2 },
  { x: 1, y: 1.45, z: 6.2, intensity: 3.2, distance: 4.5, color: 0xffcf9e },
  { x: -2, y: 2.8, z: 0.5, intensity: 9, distance: 8, color: 0xbcd4e4, powered: true },
  { x: -2, y: 2.8, z: -4.2, intensity: 9, distance: 8, color: 0xbcd4e4, powered: true },
  { x: -2.5, y: 2.85, z: -9, intensity: 34, distance: 18, color: 0xc2d8e8 },
  { x: -5.4, y: 1.5, z: -8, intensity: 5, distance: 5, color: 0x6fe0c0 },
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
