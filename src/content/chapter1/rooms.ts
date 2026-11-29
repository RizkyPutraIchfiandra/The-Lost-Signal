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
  /** Yaw for props that read better slightly turned. Collision stays axis-aligned. */
  readonly rotationY?: number;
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

// Everyday prop palette. Kept muted so added clutter stays behind the clues.
const WOOD = 0x4b3c2e;
const STEEL = 0x63707c;
const PAPER = 0xc9c4b6;
const PAPER_COOL = 0xb6c0c4;
const CARDBOARD = 0x6b5a42;
const SAFETY_RED = 0x7d3330;
const PLANT_LEAF = 0x355f40;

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

  // Lived-in reception: waiting area, water cooler, coat rack and noticeboard.
  { x: -3.75, z: 8.45, y: 0.011, width: 2.5, height: 0.018, depth: 1.8, color: 0x232a31, solid: false },
  { x: -3.82, z: 8.58, width: 0.95, depth: 0.5, height: 0.4, color: WOOD, roughness: 0.6 },
  { x: -3.96, z: 8.55, y: 0.43, width: 0.34, height: 0.04, depth: 0.24, color: PAPER, solid: false },
  { x: -3.68, z: 8.62, y: 0.46, width: 0.08, height: 0.08, depth: 0.08, color: 0xb9b2a2, solid: false },
  { x: -4.25, z: 9.28, width: 0.6, depth: 0.6, height: 0.4, color: 0x39485a, roughness: 0.85 },
  { x: -4.25, z: 9.28, y: 0.47, width: 0.54, height: 0.14, depth: 0.5, color: 0x3f5063, roughness: 0.9, solid: false },
  { x: -4.25, z: 9.55, y: 0.78, width: 0.54, height: 0.52, depth: 0.07, color: 0x3f5063, roughness: 0.9, rotationY: 0.05, solid: false },
  { x: -3.4, z: 9.28, width: 0.6, depth: 0.6, height: 0.4, color: 0x39485a, roughness: 0.85 },
  { x: -3.4, z: 9.28, y: 0.47, width: 0.54, height: 0.14, depth: 0.5, color: 0x3f5063, roughness: 0.9, solid: false },
  { x: -3.4, z: 9.55, y: 0.78, width: 0.54, height: 0.52, depth: 0.07, color: 0x3f5063, roughness: 0.9, rotationY: -0.05, solid: false },
  { x: -5.55, z: 9.28, width: 0.42, depth: 0.42, height: 0.98, color: STEEL, roughness: 0.5, metalness: 0.25 },
  { x: -5.55, z: 9.28, y: 1.24, width: 0.3, height: 0.5, depth: 0.3, color: 0x3d6a72, roughness: 0.25, solid: false },
  { x: -5.55, z: 9.05, y: 0.84, width: 0.16, height: 0.06, depth: 0.05, color: 0xb9c2c9, solid: false },
  { x: -5.55, z: 9.05, y: 0.74, width: 0.1, height: 0.1, depth: 0.05, color: 0x2a3239, solid: false },
  { x: 2.4, z: 9.35, width: 0.46, depth: 0.46, height: 0.38, color: WOOD, roughness: 0.7 },
  { x: 2.4, z: 9.35, y: 0.82, width: 0.07, height: 0.9, depth: 0.07, color: 0x3a3428, solid: false },
  { x: 2.4, z: 9.35, y: 1.30, width: 0.5, height: 0.4, depth: 0.5, color: PLANT_LEAF, roughness: 0.9, solid: false },
  { x: 2.36, z: 9.4, y: 1.49, width: 0.4, height: 0.32, depth: 0.4, color: 0x3d6b48, roughness: 0.9, solid: false },
  { x: 2.44, z: 9.31, y: 1.64, width: 0.3, height: 0.28, depth: 0.3, color: 0x2f5a3a, roughness: 0.9, solid: false },
  { x: 2.5, z: 8.66, width: 0.24, depth: 0.24, height: 0.55, color: 0x3a424a, metalness: 0.3 },
  { x: 2.46, z: 8.66, y: 0.9, width: 0.04, height: 0.75, depth: 0.04, color: 0x2f3f52, solid: false },
  { x: 2.56, z: 8.64, y: 0.86, width: 0.04, height: 0.68, depth: 0.04, color: 0x5a4b3c, solid: false },
  { x: -4.95, z: 7.5, width: 0.14, depth: 0.14, height: 1.8, color: WOOD },
  { x: -4.95, z: 7.5, y: 1.56, width: 0.56, height: 0.06, depth: 0.06, color: STEEL, metalness: 0.4, solid: false },
  { x: -5.12, z: 7.5, y: 1.16, width: 0.2, height: 0.62, depth: 0.18, color: 0x2f3f52, roughness: 0.9, solid: false },
  { x: -4.78, z: 7.5, y: 1.2, width: 0.18, height: 0.52, depth: 0.15, color: 0x4a4a3a, roughness: 0.9, solid: false },
  { x: -5.6, z: 7.85, width: 0.3, depth: 0.3, height: 0.05, color: 0x2a3239, metalness: 0.3 },
  { x: -5.6, z: 7.85, y: 0.8, width: 0.05, height: 1.55, depth: 0.05, color: STEEL, metalness: 0.4, solid: false },
  { x: -5.6, z: 7.85, y: 1.66, width: 0.34, height: 0.28, depth: 0.34, color: 0x2a2118, emissive: 0xffcf9e, emissiveIntensity: 0.55, solid: false },
  { x: -3.1, z: 9.78, y: 1.98, width: 1.3, height: 0.8, depth: 0.04, color: 0x3a2f22, roughness: 0.9, solid: false },
  { x: -3.35, z: 9.755, y: 2.08, width: 0.24, height: 0.3, depth: 0.012, color: PAPER, solid: false },
  { x: -3.04, z: 9.755, y: 2.0, width: 0.3, height: 0.22, depth: 0.012, color: PAPER_COOL, solid: false },
  { x: -2.76, z: 9.755, y: 2.12, width: 0.2, height: 0.26, depth: 0.012, color: 0xcfc7b2, solid: false },
  { x: -3.18, z: 9.755, y: 1.78, width: 0.36, height: 0.18, depth: 0.012, color: 0xd8cdb4, solid: false },
  { x: -3.35, z: 9.748, y: 2.14, width: 0.16, height: 0.014, depth: 0.008, color: 0x4a4f52, solid: false },
  { x: -3.35, z: 9.748, y: 2.0, width: 0.14, height: 0.014, depth: 0.008, color: 0x4a4f52, solid: false },
  { x: -3.04, z: 9.748, y: 2.02, width: 0.2, height: 0.014, depth: 0.008, color: 0x4a4f52, solid: false },
  { x: -2.76, z: 9.748, y: 2.14, width: 0.12, height: 0.014, depth: 0.008, color: 0x4a4f52, solid: false },
  { x: -3.18, z: 9.748, y: 1.8, width: 0.24, height: 0.014, depth: 0.008, color: 0x4a4f52, solid: false },
  { x: -5.77, z: 4.55, y: 1.8, width: 0.06, height: 0.8, depth: 1.1, color: 0x3a3428, solid: false },
  { x: -5.73, z: 4.55, y: 1.8, width: 0.02, height: 0.7, depth: 1.0, color: 0xa9b0ae, solid: false },
  { x: -5.71, z: 4.3, y: 1.92, width: 0.015, height: 0.03, depth: 0.45, color: 0x3f4c56, solid: false },
  { x: -5.71, z: 4.85, y: 1.7, width: 0.015, height: 0.04, depth: 0.34, color: 0x8d2f2b, solid: false },
  { x: -5.71, z: 4.62, y: 1.82, width: 0.015, height: 0.06, depth: 0.06, color: 0x3f4c56, solid: false },
  { x: 0.75, z: 2.3, y: 0.86, width: 0.16, height: 0.52, depth: 0.16, color: SAFETY_RED, roughness: 0.5, solid: false },
  { x: 0.75, z: 2.3, y: 1.16, width: 0.1, height: 0.08, depth: 0.1, color: 0x2a2a2a, solid: false },
  { x: 0.75, z: 2.39, y: 0.95, width: 0.04, height: 0.3, depth: 0.08, color: 0x1b1b1b, solid: false },
  { x: 1.95, z: 6.42, y: 1.1, width: 0.2, height: 0.08, depth: 0.16, color: 0x232b33, solid: false },
  { x: 1.95, z: 6.47, y: 1.16, width: 0.18, height: 0.04, depth: 0.06, color: 0x1b2229, solid: false },
  { x: 1.7, z: 5.92, y: 1.11, width: 0.09, height: 0.12, depth: 0.09, color: 0x2f3f52, solid: false },
  { x: 0.42, z: 6.2, y: 1.08, width: 0.34, height: 0.05, depth: 0.26, color: 0x3d3428, solid: false },
  { x: 0.42, z: 6.2, y: 1.12, width: 0.3, height: 0.03, depth: 0.22, color: PAPER, solid: false },
  { x: 2.0, z: 5.9, y: 1.09, width: 0.22, height: 0.07, depth: 0.16, color: 0x8b8476, solid: false },
  { x: 2.0, z: 5.9, y: 1.15, width: 0.2, height: 0.05, depth: 0.14, color: 0x6f6a5e, solid: false },
  { x: 2.45, z: 5.7, width: 0.3, depth: 0.3, height: 0.42, color: 0x2a3239, metalness: 0.2 },
  { x: -2, z: 1.55, y: 0.012, width: 1.3, height: 0.018, depth: 0.55, color: 0x1b232b, solid: false },
  // Locker door: seam, handle and vent slots.
  { x: -4.94, z: 8.5, y: 1.0, width: 0.02, height: 1.7, depth: 0.03, color: 0x1b232b, solid: false },
  { x: -4.91, z: 8.66, y: 1.02, width: 0.03, height: 0.12, depth: 0.03, color: STEEL, metalness: 0.5, solid: false },
  { x: -4.93, z: 8.6, y: 1.72, width: 0.02, height: 0.02, depth: 0.3, color: 0x1b232b, solid: false },
  { x: -4.93, z: 8.6, y: 1.78, width: 0.02, height: 0.02, depth: 0.3, color: 0x1b232b, solid: false },
  { x: -4.93, z: 8.6, y: 1.84, width: 0.02, height: 0.02, depth: 0.3, color: 0x1b232b, solid: false },
  { x: -3.3, z: 9.1, y: 3.1, width: 0.8, depth: 0.5, height: 0.05, color: 0x101a22, emissive: 0xffcf9e, emissiveIntensity: 0.4, solid: false },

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

  // Corridor everyday services: extinguisher, first aid, key cabinet and pipes.
  { x: -1.28, z: -4.3, y: 0.85, width: 0.16, height: 0.5, depth: 0.16, color: SAFETY_RED, roughness: 0.5, solid: false },
  { x: -1.3, z: -4.3, y: 1.13, width: 0.06, height: 0.08, depth: 0.06, color: 0x2a2a2a, solid: false },
  { x: -1.25, z: -3.3, y: 1.55, width: 0.09, height: 0.34, depth: 0.42, color: 0xc2c9cc, solid: false },
  { x: -1.3, z: -3.3, y: 1.55, width: 0.02, height: 0.2, depth: 0.05, color: 0x8d2f2b, solid: false },
  { x: -1.3, z: -3.3, y: 1.55, width: 0.02, height: 0.05, depth: 0.2, color: 0x8d2f2b, solid: false },
  { x: -2.86, z: -1.1, y: 1.45, width: 0.1, height: 0.42, depth: 0.34, color: 0x3a3428, solid: false },
  { x: -2.8, z: -1.1, y: 1.45, width: 0.02, height: 0.3, depth: 0.24, color: 0x2b333b, solid: false },
  { x: -2.79, z: -1.16, y: 1.55, width: 0.03, height: 0.03, depth: 0.03, color: ACCENT, solid: false },
  { x: -2.79, z: -1.04, y: 1.4, width: 0.03, height: 0.03, depth: 0.03, color: ACCENT, solid: false },
  { x: -2.74, z: -3.6, y: 0.4, width: 0.08, height: 0.08, depth: 3.2, color: STEEL, roughness: 0.4, metalness: 0.5, solid: false },
  { x: -2.74, z: -5.25, y: 1.6, width: 0.08, height: 2.4, depth: 0.08, color: STEEL, roughness: 0.4, metalness: 0.5, solid: false },
  { x: -2.74, z: -5.25, y: 0.85, width: 0.14, height: 0.06, depth: 0.14, color: 0x7d8794, solid: false },
  { x: -2.55, z: 0.7, width: 0.26, depth: 0.26, height: 0.32, color: 0x5a5f4a, roughness: 0.8 },
  { x: -2.55, z: 0.7, y: 0.72, width: 0.03, height: 0.75, depth: 0.03, color: WOOD, solid: false },
  { x: -2.55, z: 0.7, y: 1.02, width: 0.22, height: 0.16, depth: 0.12, color: 0x7a7464, solid: false },
  { x: -1.23, z: 0.2, y: 1.75, width: 0.032, height: 0.46, depth: 0.36, color: 0x3a424a, solid: false },
  { x: -1.23, z: 0.2, y: 1.75, width: 0.034, height: 0.42, depth: 0.32, color: PAPER, solid: false },
  { x: -1.252, z: 0.2, y: 1.82, width: 0.014, height: 0.03, depth: 0.2, color: 0x4a4f52, solid: false },
  { x: -1.252, z: 0.2, y: 1.72, width: 0.014, height: 0.03, depth: 0.16, color: 0x4a4f52, solid: false },
  { x: -2, z: -3.5, y: 3.12, width: 0.16, height: 0.08, depth: 0.16, color: 0xd8d3c6, solid: false },
  { x: -1.45, z: -3.0, y: 0.02, width: 0.05, height: 0.04, depth: 4.2, color: 0x141a1f, solid: false },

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

  // Lived-in control room: side table, spare chair, shelving, whiteboard, fan.
  { x: -3.62, z: -8.05, width: 0.55, depth: 0.5, height: 1.0, color: WOOD, roughness: 0.65 },
  { x: -3.64, z: -8.1, y: 1.05, width: 0.08, height: 0.09, depth: 0.08, color: 0xb9b2a2, solid: false },
  { x: -3.52, z: -8.18, y: 1.02, width: 0.2, height: 0.03, depth: 0.16, color: PAPER, solid: false },
  { x: -4.55, z: -7.25, y: 0.48, width: 0.52, height: 0.08, depth: 0.52, color: PROP_DARK, solid: false },
  { x: -4.55, z: -7.49, y: 0.84, width: 0.52, height: 0.55, depth: 0.08, color: PROP_DARK, solid: false },
  { x: -4.55, z: -7.25, y: 0.22, width: 0.1, height: 0.44, depth: 0.1, color: 0x24303c, solid: false },
  { x: -4.55, z: -7.52, y: 0.92, width: 0.34, height: 0.4, depth: 0.06, color: 0x2f3f52, roughness: 0.9, solid: false },
  { x: -6.2, z: -7.95, y: 1.21, width: 0.1, height: 0.12, depth: 0.12, color: 0x24303c, solid: false },
  { x: -4.6, z: -7.95, y: 1.21, width: 0.1, height: 0.12, depth: 0.12, color: 0x24303c, solid: false },
  // Trolley sits against the south wall so the walkway to the console stays open.
  { x: -4.0, z: -6.4, width: 0.7, depth: 0.35, height: 0.95, color: STEEL, metalness: 0.35, roughness: 0.55 },
  { x: -4.0, z: -6.4, y: 1.0, width: 0.56, height: 0.05, depth: 0.22, color: 0x2a3239, solid: false },
  { x: -3.82, z: -6.35, y: 1.14, width: 0.24, height: 0.07, depth: 0.16, color: 0x8b8476, solid: false },
  { x: -3.45, z: -11.74, y: 1.8, width: 0.62, height: 0.05, depth: 0.2, color: WOOD, solid: false },
  { x: -3.62, z: -11.74, y: 1.95, width: 0.07, height: 0.24, depth: 0.16, color: 0x3f4c56, solid: false },
  { x: -3.5, z: -11.74, y: 1.95, width: 0.07, height: 0.24, depth: 0.16, color: 0x7d3330, solid: false },
  { x: -3.38, z: -11.74, y: 1.95, width: 0.07, height: 0.24, depth: 0.16, color: 0x4a4a3a, solid: false },
  { x: -3.26, z: -11.74, y: 1.95, width: 0.07, height: 0.24, depth: 0.16, color: 0x8d9aa2, solid: false },
  { x: -2.0, z: -11.76, y: 1.95, width: 1.5, height: 0.75, depth: 0.04, color: 0x3a3428, solid: false },
  { x: -2.0, z: -11.73, y: 1.95, width: 1.4, height: 0.65, depth: 0.02, color: 0xb6bcb8, solid: false },
  { x: -2.3, z: -11.71, y: 2.05, width: 0.5, height: 0.03, depth: 0.01, color: 0x3f4c56, solid: false },
  { x: -1.9, z: -11.71, y: 1.9, width: 0.7, height: 0.03, depth: 0.01, color: 0x3f4c56, solid: false },
  { x: -2.2, z: -11.71, y: 1.78, width: 0.35, height: 0.025, depth: 0.01, color: 0x8d2f2b, solid: false },
  { x: -2.55, z: -11.7, y: 1.66, width: 0.3, height: 0.04, depth: 0.08, color: STEEL, metalness: 0.3, solid: false },
  { x: 1.76, z: -8.4, y: 2.2, width: 0.05, height: 0.22, depth: 0.5, color: 0x0b1418, solid: false },
  { x: 1.72, z: -8.4, y: 2.2, width: 0.012, height: 0.13, depth: 0.36, color: 0x0b1418, emissive: 0x2b8f7e, emissiveIntensity: 0.6, solid: false },
  { x: 1.35, z: -7.9, width: 0.3, depth: 0.28, height: 0.05, color: 0x2a3239, metalness: 0.3 },
  { x: 1.35, z: -7.9, y: 0.7, width: 0.05, height: 1.3, depth: 0.05, color: STEEL, metalness: 0.4, solid: false },
  { x: 1.35, z: -7.9, y: 1.44, width: 0.4, height: 0.38, depth: 0.14, color: 0x3b4a59, solid: false },
  { x: 1.28, z: -7.96, y: 1.44, width: 0.3, height: 0.3, depth: 0.02, color: 0x1b232b, solid: false },
  { x: -3.55, z: -10.75, width: 0.55, depth: 0.5, height: 0.45, color: CARDBOARD, roughness: 0.9 },
  { x: -3.55, z: -10.75, y: 0.53, width: 0.48, height: 0.32, depth: 0.44, color: 0x74624a, roughness: 0.9, solid: false },
  { x: -3.55, z: -10.75, y: 0.71, width: 0.5, height: 0.03, depth: 0.46, color: 0x8f8672, solid: false },
  { x: -6.1, z: -6.55, width: 0.3, depth: 0.3, height: 0.5, color: 0x2a3239, metalness: 0.2 },
  { x: -5.92, z: -10.38, y: 1.25, width: 0.03, height: 0.75, depth: 0.03, color: 0x141a1f, solid: false },
  { x: -5.92, z: -10.2, y: 1.25, width: 0.03, height: 0.75, depth: 0.03, color: 0x141a1f, solid: false },
  { x: -5.92, z: -10.02, y: 1.25, width: 0.03, height: 0.75, depth: 0.03, color: 0x141a1f, solid: false },
  { x: -5.92, z: -9.84, y: 1.25, width: 0.03, height: 0.75, depth: 0.03, color: 0x141a1f, solid: false },
  { x: -6.2, z: -11, y: 1.47, width: 0.6, height: 0.1, depth: 0.5, color: 0x3a3428, solid: false },
  { x: -6.35, z: -11.05, y: 1.53, width: 0.12, height: 0.06, depth: 0.1, color: PAPER, solid: false },
  { x: -6.05, z: -11.05, y: 1.53, width: 0.12, height: 0.06, depth: 0.1, color: PAPER_COOL, solid: false },
  { x: 1.35, z: -9.65, width: 0.45, depth: 0.4, height: 0.95, color: PROP_DARK, metalness: 0.2 },
  { x: 1.35, z: -9.65, y: 1.01, width: 0.24, height: 0.07, depth: 0.18, color: PAPER, solid: false },
  { x: 1.35, z: -9.65, y: 1.07, width: 0.2, height: 0.05, depth: 0.14, color: CARDBOARD, solid: false },
  { x: 0.2, z: -9.7, y: 0.03, width: 0.12, height: 0.03, depth: 0.5, color: 0x1b232b, solid: false },
  { x: 0.2, z: -9.48, y: 0.045, width: 0.03, height: 0.03, depth: 0.03, color: 0x0b1418, emissive: 0x8d2f2b, emissiveIntensity: 0.6, solid: false },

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
  { x: -5.6, y: 1.58, z: 7.85, intensity: 2.2, distance: 3.8, color: 0xffcf9e },
  { x: -3.3, y: 2.5, z: 9.05, intensity: 4, distance: 5.5, color: 0xffd9b4 },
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
