import { aabbFromCenter, type Aabb } from '../../core/geometry';
import type { Interactable } from '../../interaction/targeting';
import type { SurfaceKind } from '../../rendering/textures';
import type { EvidenceId } from './evidence';
import type { AudioLogId } from './narrative';
import type { ArchivePuzzleId } from '../../puzzles/archive';
import type { FusePuzzleId } from '../../puzzles/fuse';
import type { TuningPuzzleId } from '../../puzzles/tuning';

export type ZoneId = 'reception' | 'corridor' | 'control' | 'archive' | 'equipment';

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
  /** Tilt for dials, knobs, pipes and lamp shades. */
  readonly rotationX?: number;
  readonly rotationZ?: number;
  /** Cylinders break up the box language for dials, pipes and lamp stems. */
  readonly shape?: 'box' | 'cylinder';
  readonly segments?: number;
  /** Procedural surface family; omitted means flat painted material. */
  readonly surface?: SurfaceKind;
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
  /** Downward cone. Cheaper than a shadowed point light and reads as a fixture. */
  readonly spot?: { readonly angle: number; readonly penumbra: number };
  /** Shadow casting is limited to the few lights the player stands under. */
  readonly shadow?: boolean;
  /** One failing tube; intensity dips on its own. */
  readonly flicker?: boolean;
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

// ---------------------------------------------------------------------------
// Prop kit. Room shells and hero objects are assembled from several parts so
// important equipment never reads as a single cube. Only floor-grounded bases
// are solid; detail parts opt out of collision.
// ---------------------------------------------------------------------------

type Extra = Partial<Omit<BoxSpec, 'x' | 'z' | 'width' | 'height' | 'depth' | 'color'>>;

/** Floor-grounded base: solid footprint and the object's real silhouette. */
function body(x: number, z: number, w: number, h: number, d: number, color: number, extra: Extra = {}): BoxSpec {
  return { x, z, width: w, height: h, depth: d, color, ...extra };
}

/** Attached detail: never collides, always positioned by centre height. */
function trim(x: number, z: number, y: number, w: number, h: number, d: number, color: number, extra: Extra = {}): BoxSpec {
  return { x, z, y, width: w, height: h, depth: d, color, solid: false, ...extra };
}

function dial(x: number, z: number, y: number, radius: number, depth: number, color: number, extra: Extra = {}): BoxSpec {
  return trim(x, z, y, radius * 2, depth, radius * 2, color, {
    shape: 'cylinder',
    rotationX: Math.PI / 2,
    segments: 14,
    ...extra,
  });
}

/** Vertical pipe; `rotationZ` turns it along X, `rotationX` along Z. */
function pipe(
  x: number,
  z: number,
  y: number,
  length: number,
  radius: number,
  color: number,
  axis: 'y' | 'x' | 'z' = 'y',
  extra: Extra = {},
): BoxSpec {
  const rotation = axis === 'y' ? {} : axis === 'x' ? { rotationZ: Math.PI / 2 } : { rotationX: Math.PI / 2 };
  return trim(x, z, y, radius * 2, length, radius * 2, color, {
    shape: 'cylinder',
    segments: 10,
    ...rotation,
    ...extra,
  });
}

/** Cabinet with drawer fronts and handles, facing +Z (south) by default. */
function cabinet(
  x: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  drawers: number,
  face = 1,
): readonly BoxSpec[] {
  const parts: BoxSpec[] = [body(x, z, w, h, d, color, { surface: 'metal', roughness: 0.55, metalness: 0.25 })];
  const front = z + (d / 2 + 0.012) * face;
  const gap = 0.02;
  const drawerHeight = (h - 0.12 - gap * (drawers - 1)) / drawers;
  for (let index = 0; index < drawers; index += 1) {
    const y = 0.07 + drawerHeight / 2 + index * (drawerHeight + gap);
    parts.push(trim(x, front, y, w - 0.09, drawerHeight, 0.02, color, { surface: 'metal', metalness: 0.2 }));
    parts.push(trim(x, front + 0.012 * face, y, w * 0.34, 0.028, 0.02, STEEL, { metalness: 0.55 }));
    parts.push(trim(x, front + 0.022 * face, y + drawerHeight / 2 - 0.04, w - 0.16, 0.012, 0.008, PAPER, { surface: 'paper' }));
  }
  return parts;
}

/** Low CRT terminal: bezel, glass, stand, power LED. */
function crt(x: number, z: number, y: number, w: number, h: number, face = 1, glow = 0x2b8f7e): readonly BoxSpec[] {
  const d = 0.34;
  const front = z + (d / 2) * face;
  return [
    trim(x, z, y, w, h, d, 0x1c242b, { surface: 'metal', roughness: 0.55 }),
    trim(x, front, y, w - 0.05, h - 0.05, 0.02, 0x0a1214, {
      emissive: glow,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    }),
    trim(x, front + 0.014 * face, y - h / 2 + 0.035, 0.035, 0.014, 0.01, glow, { emissive: glow, emissiveIntensity: 1.2 }),
    trim(x, z, y - h / 2 - 0.03, w * 0.32, 0.05, d * 0.6, 0x232b33, { surface: 'metal' }),
    trim(x, z, y - h / 2 - 0.08, w * 0.5, 0.04, d * 0.8, 0x232b33),
  ];
}

/** Typed keyboard and mouse beside a terminal. */
function keyboard(x: number, z: number, y: number, w = 0.42): readonly BoxSpec[] {
  return [
    trim(x, z, y, w, 0.025, 0.15, 0x2a3239, { surface: 'metal', roughness: 0.6 }),
    trim(x, z, y + 0.016, w - 0.05, 0.006, 0.115, 0x151b20),
    trim(x + w / 2 + 0.09, z + 0.01, y, 0.06, 0.03, 0.1, 0x2a3239),
  ];
}

/** Office chair: seat, back, gas lift and a five-arm base. */
function chair(x: number, z: number, face = 1, fabric = 0x35424f): readonly BoxSpec[] {
  return [
    body(x, z, 0.5, 0.06, 0.5, fabric, { solid: false, y: 0.47, surface: 'fabric', roughness: 0.95 }),
    trim(x, z - 0.24 * face, 0.82, 0.5, 0.52, 0.07, fabric, { surface: 'fabric', rotationX: -0.08 * face }),
    trim(x, z, 0.25, 0.09, 0.38, 0.09, STEEL, { metalness: 0.5 }),
    trim(x, z, 0.045, 0.06, 0.06, 0.5, 0x24303c),
    trim(x, z, 0.045, 0.5, 0.06, 0.06, 0x24303c),
  ];
}

/** Ceiling fixture with a warm diffuser, the visible partner of a point light. */
function ceilingLamp(x: number, z: number, y: number, color = 0xffcf9e, w = 0.75): readonly BoxSpec[] {
  return [
    trim(x, z, y, w, 0.06, 0.32, 0x0f161d),
    trim(x, z, y - 0.055, w - 0.1, 0.04, 0.24, color, { emissive: color, emissiveIntensity: 1.1, roughness: 0.4 }),
    trim(x, z, y + 0.16, 0.03, 0.32, 0.03, 0x3a4a58),
  ];
}

/**
 * Reception (south, z 2..10) → corridor (z -6..2) → control room (z -12..-6).
 * Geometry and colliders both come from these specs, so they cannot drift.
 */
const WALL_HEIGHT = 3.8;
const WALL_TOP = WALL_HEIGHT / 2;

export const ROOM_BOXES: readonly BoxSpec[] = [
  // Reception shell: widened east and deepened south. Interior x -6..6.2, z 2..12.2.
  body(0.1, 12.2, 12.8, WALL_HEIGHT, 0.4, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(6.2, 7.1, 0.4, WALL_HEIGHT, 10.2, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(-6, 7.1, 0.4, WALL_HEIGHT, 10.2, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
  body(-4.6, 2, 3.2, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
  body(2.7, 2, 7.4, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),

  // Corridor shell, with an equipment-room doorway in the west wall.
  body(-3, -3.1, 0.4, WALL_HEIGHT, 5.8, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(-3, 1.6, 0.4, WALL_HEIGHT, 0.8, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(-1, -2, 0.4, WALL_HEIGHT, 8.4, WALL, { y: WALL_TOP, surface: 'wall' }),
  // Doorway facing pieces: jamb trim plus the lintel above head height.
  trim(-2.78, -0.2, 1.25, 0.08, 2.5, 0.08, 0x1b242c),
  trim(-2.78, 1.2, 1.25, 0.08, 2.5, 0.08, 0x1b242c),
  trim(-3, 0.5, 3.15, 0.44, 1.3, 1.48, WALL, { surface: 'wallDark' }),

  // Control room shell: widened east and extended north. Interior x -7..4.6, z -15.2..-6.
  body(-1.2, -15.2, 12.0, WALL_HEIGHT, 0.4, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(-7, -10.6, 0.4, WALL_HEIGHT, 9.2, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
  body(4.6, -13.4, 0.4, WALL_HEIGHT, 3.6, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(4.6, -7.8, 0.4, WALL_HEIGHT, 3.6, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(-5.1, -6, 4.2, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
  body(1.9, -6, 5.8, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
  // Two metres of clear opening: the player is 0.7 wide, so both jambs stay clear.
  trim(4.62, -11.6, 1.25, 0.08, 2.5, 0.08, 0x1b242c),
  trim(4.62, -9.6, 1.25, 0.08, 2.5, 0.08, 0x1b242c),
  trim(4.6, -10.6, 3.15, 0.44, 1.3, 2.08, WALL, { surface: 'wallDark' }),

  // Equipment room west of the corridor. Interior x -8.2..-3.2, z -5.6..1.4.
  body(-8.4, -2.1, 0.4, WALL_HEIGHT, 7.0, WALL_DARK, { y: WALL_TOP, surface: 'concrete' }),
  body(-5.8, -5.8, 5.6, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'concrete' }),
  body(-5.9, 1.6, 5.4, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),

  // Archive room east of the control room. Interior x 5.0..9.6, z -14.6..-8.2.
  body(9.8, -11.4, 0.4, WALL_HEIGHT, 6.8, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(7.4, -14.8, 5.2, WALL_HEIGHT, 0.4, WALL, { y: WALL_TOP, surface: 'wall' }),
  body(7.4, -8.0, 5.2, WALL_HEIGHT, 0.4, WALL, { y: WALL_TOP, surface: 'wall' }),

  // Ceilings. Raised so the rooms read as a facility, not a corridor box.
  trim(0.1, 7.1, 3.9, 12.8, 0.2, 10.4, CEILING, { surface: 'ceiling' }),
  trim(-2, -2, 3.9, 2.4, 0.2, 8.4, CEILING, { surface: 'ceiling' }),
  trim(-1.2, -10.6, 3.9, 12.0, 0.2, 9.4, CEILING, { surface: 'ceiling' }),
  trim(7.4, -11.4, 3.9, 5.2, 0.2, 6.8, CEILING, { surface: 'ceiling' }),
  trim(-5.7, -2.1, 3.9, 5.4, 0.2, 7.0, CEILING, { surface: 'ceiling' }),

  // Structural ribs break up the long ceilings and give the lighting something to fall on.
  ...[-3.4, 0.6, 5.2, 8.6, 11.2].flatMap((z) => [
    trim(0.1, z, 3.68, 12.6, 0.22, 0.18, 0x1c262e, { surface: 'metal', metalness: 0.3 }),
    trim(-2, z, 3.68, 2.3, 0.22, 0.18, 0x1c262e, { surface: 'metal', metalness: 0.3 }),
  ]),
  ...[-13.8, -11.2, -8.4].map((z) =>
    trim(-1.2, z, 3.68, 11.8, 0.22, 0.18, 0x1c262e, { surface: 'metal', metalness: 0.3 }),
  ),
  ...[-12.6, -9.8].map((z) =>
    trim(7.4, z, 3.68, 5.0, 0.22, 0.18, 0x1c262e, { surface: 'metal', metalness: 0.3 }),
  ),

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
  // Terminal chair on the south side, so the walk to the archive door stays open.
  { x: 1.2, z: -11.9, y: 0.48, width: 0.5, height: 0.08, depth: 0.5, color: PROP_DARK, solid: false },
  { x: 1.2, z: -11.66, y: 0.84, width: 0.5, height: 0.55, depth: 0.08, color: PROP_DARK, solid: false },
  { x: 1.2, z: -11.9, y: 0.22, width: 0.1, height: 0.44, depth: 0.1, color: 0x24303c, solid: false },
  { x: -6.79, z: -8.6, y: 2.0, width: 0.04, height: 0.9, depth: 1.4, color: 0x0c171a, emissive: 0x4f8f9f, emissiveIntensity: 0.3, solid: false },
  { x: -2.5, z: -10.6, y: 2.75, width: 4.0, height: 0.08, depth: 0.08, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -2.5, z: -7.4, y: 2.75, width: 3.2, height: 0.08, depth: 0.08, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -2, z: -8.2, y: 0.015, width: 0.05, depth: 3.4, height: 0.02, color: 0x0d1a1c, emissive: 0x7fb6c9, emissiveIntensity: 1.1, solid: false },
  { x: -2, z: -6.16, y: 0.02, width: 1.4, depth: 0.08, height: 0.02, color: 0x0d1a1c, emissive: 0xbfd6e6, emissiveIntensity: 0.9, solid: false },
  { x: 3.9, z: -8.6, width: 0.65, depth: 0.65, height: 0.55, color: PROP_DARK },
  { x: 3.55, z: -7.75, width: 0.5, depth: 0.5, height: 0.38, color: 0x24303c },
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

  // Wayfinding signs above both corridor mouths: dark backing plus a lit bar,
  // so they read as signs rather than a blown-out slab.
  { x: -2, z: 1.87, y: 2.6, width: 1.34, depth: 0.05, height: 0.4, color: 0x0a1216, solid: false },
  { x: -2, z: 1.83, y: 2.6, width: 1.16, depth: 0.03, height: 0.16, color: 0x0d1a1c, emissive: COOL_LIGHT, emissiveIntensity: 0.42, solid: false },
  { x: -2, z: -5.87, y: 2.6, width: 1.34, depth: 0.05, height: 0.4, color: 0x0a1216, solid: false },
  { x: -2, z: -5.83, y: 2.6, width: 1.16, depth: 0.03, height: 0.16, color: 0x0d1a1c, emissive: COOL_LIGHT, emissiveIntensity: 0.42, solid: false },

  // --- Reception counter detail. Nothing crosses the sign-in marker at (0.9, 6.1). ---
  trim(1, 6.69, 0.53, 2.44, 1.02, 0.08, WOOD, { surface: 'wood', roughness: 0.6 }),
  trim(1, 6.69, 1.065, 2.58, 0.05, 0.13, WOOD, { surface: 'wood' }),
  trim(1, 6.69, 0.06, 2.3, 0.12, 0.16, 0x171f26),
  trim(-0.12, 6.65, 0.45, 0.6, 0.8, 0.06, PROP_DARK, { surface: 'metal' }),
  trim(-0.12, 6.61, 0.45, 0.48, 0.02, 0.03, STEEL),
  trim(1.86, 6.65, 0.45, 0.6, 0.8, 0.06, PROP_DARK, { surface: 'metal' }),
  trim(1.86, 6.61, 0.45, 0.48, 0.02, 0.03, STEEL),
  trim(1.5, 5.92, 1.17, 0.66, 0.24, 0.18, 0x1b232b, { surface: 'metal' }),
  trim(1.5, 6.01, 1.31, 0.6, 0.3, 0.08, 0x0a1214, { emissive: 0x2b8f7e, emissiveIntensity: 0.55 }),
  ...keyboard(1.5, 6.32, 1.07),
  trim(-0.42, 6.28, 1.06, 0.2, 0.06, 0.14, 0x232b33),
  trim(-0.42, 6.3, 1.1, 0.14, 0.04, 0.09, 0x2f3f52),
  trim(1.98, 6.3, 1.1, 0.13, 0.14, 0.13, 0xd9d2c2, { surface: 'paper' }),
  trim(2.22, 6.24, 1.09, 0.16, 0.02, 0.24, CARDBOARD),
  // Wall clock above the counter.
  dial(-1.5, 2.22, 2.62, 0.18, 0.05, 0x1a2229),
  dial(-1.5, 2.185, 2.62, 0.15, 0.02, 0xd8d3c4, { emissive: 0xd8d3c4, emissiveIntensity: 0.12 }),
  trim(-1.5, 2.16, 2.62, 0.014, 0.1, 0.014, 0x2b3238),
  trim(-1.5, 2.16, 2.66, 0.07, 0.014, 0.014, 0x2b3238),
  // Corridor mouth: jambs and a lintel make the opening read as a door.
  trim(-2.86, 2.0, 1.15, 0.12, 2.3, 0.42, 0x202a33, { surface: 'metal' }),
  trim(-1.14, 2.0, 1.15, 0.12, 2.3, 0.42, 0x202a33, { surface: 'metal' }),
  trim(-2.0, 2.0, 2.32, 1.84, 0.1, 0.46, WALL_DARK, { surface: 'wallDark' }),

  // Fuse panel housing, hinge strap and warning label.
  trim(-2.87, -2.4, 1.5, 0.16, 0.94, 0.72, 0x26313b, { surface: 'metal', metalness: 0.3 }),
  trim(-2.78, -2.4, 1.84, 0.05, 0.16, 0.5, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.3 }),
  trim(-2.79, -2.72, 1.5, 0.05, 0.2, 0.03, STEEL, { metalness: 0.4 }),
  trim(-2.79, -2.08, 1.5, 0.05, 0.2, 0.03, STEEL, { metalness: 0.4 }),

  // --- Equipment room: switchgear, generator, bench and services. ---
  ...cabinet(-7.3, -5.38, 1.1, 2.0, 0.55, 0x3a4753, 4, -1),
  ...cabinet(-6.1, -5.38, 1.1, 2.0, 0.55, 0x3a4753, 4, -1),
  trim(-6.7, -5.1, 1.86, 2.34, 0.06, 0.16, 0x1a222a, { surface: 'metal' }),
  trim(-6.7, -5.07, 1.72, 1.9, 0.03, 0.02, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.35 }),
  pipe(-8.1, -3.4, 1.9, 3.6, 0.06, STEEL, 'y', { metalness: 0.45 }),
  pipe(-8.1, 0.4, 1.9, 3.6, 0.06, STEEL, 'y', { metalness: 0.45 }),
  pipe(-8.1, -1.5, 3.5, 3.6, 0.055, STEEL, 'z', { metalness: 0.45 }),
  pipe(-8.1, -1.5, 2.9, 3.6, 0.045, 0x7d5a3c, 'z', { surface: 'rusted' }),
  pipe(-8.1, -1.5, 2.3, 3.6, 0.045, 0x7d5a3c, 'z', { surface: 'rusted' }),
  pipe(-5.5, -5.55, 2.7, 3.0, 0.04, STEEL, 'x', { metalness: 0.45 }),
  // Generator: body, cooling fins, vent grille, gauge and exhaust.
  body(-7.2, 0.45, 1.5, 1.5, 1.1, 0x3f4b57, { surface: 'metal', metalness: 0.35, roughness: 0.5 }),
  trim(-7.2, 0.42, 1.16, 1.42, 0.5, 0.9, 0x46525e, { surface: 'metal', metalness: 0.3 }),
  ...[-0.35, -0.15, 0.05, 0.25].map((offset) =>
    trim(-7.2 + offset, 0.02, 0.9, 0.05, 0.85, 0.92, 0x2c363f, { surface: 'metal' }),
  ),
  trim(-7.2, 0.42, 1.28, 0.5, 0.22, 0.04, 0x0a1214, { emissive: 0x6fe0c0, emissiveIntensity: 0.4 }),
  dial(-6.75, 0.42, 1.02, 0.1, 0.04, 0x1b232b),
  dial(-6.72, 0.42, 1.02, 0.075, 0.02, 0xd8d3c4, { emissive: 0xd8d3c4, emissiveIntensity: 0.1 }),
  trim(-7.2, 0.42, 1.53, 1.16, 0.05, 0.84, SAFETY_RED, { roughness: 0.6 }),
  pipe(-7.95, 0.95, 2.4, 2.6, 0.075, 0x5b5348, 'y', { surface: 'rusted' }),
  // Workbench with vice, toolbox and parts bins.
  body(-4.7, -0.6, 1.9, 0.9, 0.72, WOOD, { surface: 'wood', roughness: 0.7 }),
  trim(-4.7, -0.6, 0.92, 1.98, 0.05, 0.8, 0x5c4a36, { surface: 'wood' }),
  trim(-4.7, -0.6, 0.28, 1.78, 0.06, 0.62, 0x2a2420),
  trim(-5.35, -0.45, 1.02, 0.18, 0.16, 0.24, STEEL, { metalness: 0.5 }),
  trim(-5.35, -0.26, 1.02, 0.1, 0.08, 0.2, 0x2b333b),
  trim(-4.3, -0.62, 1.06, 0.5, 0.24, 0.26, 0x8d2f2b, { roughness: 0.55 }),
  trim(-4.3, -0.62, 1.19, 0.42, 0.05, 0.2, 0x1b232b),
  trim(-3.85, -0.5, 1.0, 0.3, 0.12, 0.34, 0x3a4a58, { surface: 'metal' }),
  trim(-3.85, -0.5, 1.06, 0.24, 0.02, 0.28, 0x141c22),
  // Cable spool, drum and spill.
  body(-4.0, -4.55, 0.62, 0.9, 0.62, SAFETY_RED, { shape: 'cylinder', segments: 16, roughness: 0.6, metalness: 0.3 }),
  trim(-4.0, -4.55, 0.9, 0.66, 0.04, 0.66, 0x2a3239, { shape: 'cylinder', segments: 16 }),
  trim(-4.0, -4.55, 0.04, 0.68, 0.05, 0.68, 0x2a3239, { shape: 'cylinder', segments: 16 }),
  trim(-4.0, -4.55, 0.45, 0.64, 0.5, 0.64, 0x1b2228, { shape: 'cylinder', segments: 16 }),
  trim(-4.75, -5.05, 0.008, 1.5, 0.014, 1.0, 0x141c22),
  body(-3.65, -3.2, 0.5, 0.7, 0.5, STEEL, { shape: 'cylinder', segments: 12, metalness: 0.4, roughness: 0.5 }),
  trim(-3.65, -3.2, 0.71, 0.54, 0.03, 0.54, 0x2a3239, { shape: 'cylinder', segments: 12 }),
  // Wall ladder and safety sign.
  ...[0, 0.42].map((offset) => pipe(-8.14, -1.1 + offset, 1.6, 3.1, 0.03, STEEL, 'y', { metalness: 0.4 })),
  ...[0.4, 0.9, 1.4, 1.9, 2.4, 2.9].map((y) =>
    trim(-8.14, -0.89, y, 0.04, 0.03, 0.44, STEEL, { metalness: 0.4 }),
  ),
  trim(-8.16, -4.4, 2.0, 0.02, 0.5, 0.6, 0xd8cdb4, { surface: 'poster' }),
  trim(-8.14, -4.4, 2.0, 0.02, 0.3, 0.4, SAFETY_RED),
  ...ceilingLamp(-5.7, -2.1, 3.72, 0xbfe6d8, 1.1),
  ...ceilingLamp(-5.7, 0.2, 3.72, 0xbfe6d8, 0.9),

  // --- Archive room: shelving, index cabinet, reading desk and cart. ---
  ...[5.7, 7.2, 8.7].flatMap((x) => [
    body(x, -14.32, 1.4, 2.1, 0.5, 0x39434d, { surface: 'metal', metalness: 0.25 }),
    ...[0.42, 0.92, 1.42, 1.92].map((y) =>
      trim(x, -14.32, y, 1.3, 0.035, 0.44, 0x4a565f, { surface: 'metal' }),
    ),
    trim(x, -14.06, 1.06, 1.24, 0.03, 0.02, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.2 }),
  ]),
  ...[5.55, 6.05, 6.55, 7.05, 7.55, 8.05, 8.55].flatMap((x, index) => {
    const height = 0.24 + (index % 3) * 0.04;
    return [
      trim(x, -14.3, 1.98, 0.4, height, 0.34, index % 2 === 0 ? CARDBOARD : PAPER, {
        surface: index % 2 === 0 ? undefined : 'paper',
      }),
      trim(x, -14.28, 2.12, 0.3, 0.02, 0.22, 0x3a3428),
    ];
  }),
  // East wall bays, aligned with the archive interior.
  ...[-12.6, -10.2].flatMap((z) => [
    body(9.45, z, 0.5, 2.1, 1.7, 0x39434d, { surface: 'metal', metalness: 0.25 }),
    ...[0.42, 0.92, 1.42, 1.92].map((y) =>
      trim(9.45, z, y, 0.44, 0.035, 1.6, 0x4a565f, { surface: 'metal' }),
    ),
  ]),
  // Index cabinet bank: eight drawers and a card tray.
  body(6.65, -8.85, 1.7, 0.98, 0.62, 0x3c4650, { surface: 'metal', metalness: 0.25 }),
  trim(6.65, -8.85, 1.01, 1.78, 0.05, 0.7, 0x2c353d, { surface: 'metal' }),
  ...[0, 1, 2, 3].flatMap((row) =>
    [0, 1, 2, 3].flatMap((col) => [
      trim(6.2 + col * 0.3, -9.17, 0.18 + row * 0.22, 0.27, 0.2, 0.02, 0x46525c, { surface: 'metal' }),
      trim(6.2 + col * 0.3, -9.19, 0.18 + row * 0.22, 0.16, 0.022, 0.02, PAPER, { surface: 'paper' }),
    ]),
  ),
  // Reading desk, terminal and chair.
  body(7.9, -12.5, 1.7, 0.92, 0.85, WOOD, { surface: 'wood', roughness: 0.65 }),
  trim(7.9, -12.5, 0.94, 1.8, 0.05, 0.92, 0x5c4a36, { surface: 'wood' }),
  ...crt(7.9, -12.72, 1.2, 0.56, 0.42, 1, 0xd9b26a),
  ...keyboard(7.9, -12.35, 0.99),
  trim(8.55, -12.4, 1.0, 0.24, 0.04, 0.3, PAPER, { surface: 'paper' }),
  trim(8.55, -12.4, 1.02, 0.2, 0.02, 0.26, 0xd8cdb4, { surface: 'paper' }),
  ...chair(7.75, -11.85, -1, 0x3a4450),
  // Files on a cart and boxes on the floor.
  body(5.6, -12.9, 0.8, 0.86, 0.52, 0x39434d, { surface: 'metal', metalness: 0.25 }),
  trim(5.6, -12.9, 0.87, 0.84, 0.03, 0.56, 0x4a565f),
  ...[0, 1, 2].map((index) =>
    trim(5.6, -12.92, 0.92 + index * 0.06, 0.6, 0.05, 0.38, index === 1 ? PAPER : CARDBOARD, {
      surface: index === 1 ? 'paper' : undefined,
    }),
  ),
  body(6.0, -9.9, 0.62, 0.45, 0.5, CARDBOARD),
  trim(6.0, -9.9, 0.47, 0.56, 0.03, 0.44, 0x8f8672),
  trim(6.0, -9.9, 0.52, 0.44, 0.06, 0.34, 0x74624a),
  trim(7.2, -9.2, 0.012, 2.2, 0.018, 1.4, 0x232a31),
  ...ceilingLamp(7.4, -11.4, 3.72, 0xffd9b4, 1.3),

  // --- Control room hero equipment: monitor wall, receivers, chart table. ---
  // Monitor wall along the north wall, above the archive terminal.
  ...[[-3.3, 0], [-1.6, 0], [0.1, 0]].flatMap(([x], index) => [
    trim(x ?? 0, -14.92, 1.95, 0.9, 0.62, 0.12, 0x1b232b, { surface: 'metal' }),
    trim(x ?? 0, -14.84, 1.95, 0.78, 0.5, 0.03, 0x0a1214, {
      emissive: index === 1 ? 0xd9b26a : 0x2f9f8a,
      emissiveIntensity: 0.55,
    }),
    trim(x ?? 0, -14.9, 1.56, 1.05, 0.06, 0.3, 0x2a3239, { surface: 'metal' }),
  ]),
  // Receiver console dress: panel, dials, meter, speaker and cable gland.
  trim(-5.4, -7.72, 0.94, 2.5, 0.34, 0.08, 0x2f3b47, { surface: 'metal', roughness: 0.5, rotationX: 0.12 }),
  ...[0, 1, 2, 3].map((index) =>
    dial(-6.25 + index * 0.4, -7.68, 0.9, 0.075, 0.045, 0x1b232b),
  ),
  dial(-5.55, -7.67, 1.05, 0.13, 0.03, 0x1b232b),
  trim(-6.15, -7.66, 1.05, 0.42, 0.22, 0.03, 0x081416, { emissive: 0x6fe0c0, emissiveIntensity: 0.55 }),
  trim(-4.45, -7.67, 0.98, 0.34, 0.16, 0.03, 0x0e1518, { emissive: 0x4fbfa8, emissiveIntensity: 0.3 }),
  ...[0, 1, 2, 3, 4].map((index) =>
    trim(-4.45, -7.65, 0.92 + index * 0.03, 0.28, 0.014, 0.01, 0x26313a),
  ),
  trim(-6.6, -7.74, 0.72, 0.34, 0.12, 0.04, 0x1b232b),
  trim(-6.6, -7.7, 0.72, 0.26, 0.07, 0.02, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.15 }),
  pipe(-6.85, -8.85, 0.62, 0.9, 0.03, 0x1b232b, 'y'),
  pipe(-6.85, -8.62, 0.2, 0.5, 0.03, 0x1b232b, 'z'),
  trim(-5.4, -8.7, 0.28, 2.5, 0.12, 0.04, 0x1b232b),
  // Chart table with maps and a lamp.
  body(-2.6, -13.55, 2.2, 0.86, 1.15, WOOD, { surface: 'wood', roughness: 0.7 }),
  trim(-2.6, -13.55, 0.88, 2.3, 0.05, 1.24, 0x5c4a36, { surface: 'wood' }),
  trim(-2.6, -13.55, 0.9, 1.7, 0.02, 0.9, PAPER, { surface: 'paper', rotationZ: 0.03 }),
  trim(-2.25, -13.4, 0.92, 0.5, 0.02, 0.32, 0xb6c0c4, { surface: 'paper' }),
  trim(-3.2, -13.4, 0.95, 0.02, 0.08, 0.08, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.3 }),
  trim(-3.2, -13.66, 0.98, 0.04, 0.16, 0.04, STEEL),
  trim(-2.6, -14.0, 0.98, 0.4, 0.06, 0.26, 0x2a3239, { surface: 'metal' }),
  ...chair(-2.0, -13.0, -1, 0x3a4450),
  ...chair(-3.3, -13.0, -1, 0x333f4a),
  // Instrument rack on the east wall with status LEDs.
  body(3.95, -13.9, 0.72, 1.9, 0.8, 0x2a343e, { surface: 'metal', metalness: 0.3 }),
  ...[0.3, 0.62, 0.94, 1.26, 1.58].map((y) =>
    trim(3.56, -13.9, y, 0.04, 0.24, 0.66, 0x3a4753, { surface: 'metal' }),
  ),
  ...[0.36, 0.71, 1.03, 1.35].map((y) =>
    trim(3.54, -13.72, y, 0.03, 0.03, 0.03, 0x6fe0c0, { emissive: 0x6fe0c0, emissiveIntensity: 1.3 }),
  ),
  trim(3.54, -14.06, 1.5, 0.03, 0.03, 0.03, 0xd9b26a, { emissive: 0xd9b26a, emissiveIntensity: 1.1 }),
  // Ceiling cable bundles and a wall clock.
  pipe(-1.2, -7.0, 3.45, 8.0, 0.05, 0x1b232b, 'z'),
  pipe(-0.6, -7.0, 3.4, 8.0, 0.04, 0x1b232b, 'z'),
  dial(3.2, -6.22, 2.55, 0.19, 0.05, 0x1a2229),
  dial(3.2, -6.185, 2.55, 0.16, 0.02, 0xd8d3c4, { emissive: 0xd8d3c4, emissiveIntensity: 0.12 }),
  trim(3.2, -6.16, 2.55, 0.014, 0.1, 0.014, 0x2b3238),
  trim(3.2, -6.16, 2.59, 0.07, 0.014, 0.014, 0x2b3238),
  trim(-4.3, -14.55, 0.012, 1.7, 0.018, 1.2, 0x232a31),

  // Ceiling fixtures; the visible partner of each room light.
  ...ceilingLamp(-1.5, 6.5, 3.72, COOL_LIGHT, 1.6),
  ...ceilingLamp(-4.4, 4.4, 3.72, 0xffd9b4, 0.9),
  ...ceilingLamp(2.6, 9.4, 3.72, 0xffd9b4, 0.9),
  ...ceilingLamp(-2, 0.5, 3.72, COOL_LIGHT, 0.7),
  ...ceilingLamp(-2, -4.2, 3.72, COOL_LIGHT, 0.7),
  ...ceilingLamp(-2.5, -9, 3.72, COOL_LIGHT, 1.8),
  ...ceilingLamp(-5.4, -13.6, 3.72, COOL_LIGHT, 1.2),
  ...ceilingLamp(-1.2, -14.2, 3.72, COOL_LIGHT, 1.0),
  ...ceilingLamp(7.4, -11.4, 3.72, 0xffd9b4, 1.3),
];

/** Flat footprints only; non-solid pieces are decorative or overhead. */
export function collidersFor(boxes: readonly BoxSpec[] = ROOM_BOXES): Aabb[] {
  return boxes
    .filter((box) => box.solid !== false)
    .map((box) => aabbFromCenter(box.x, box.z, box.width, box.depth));
}

/** Light positions follow the fixtures, so the room never glows from nowhere. */
export const ROOM_LIGHTS: readonly LightSpec[] = [
  // Reception: cool entry wash, warm counter task light, waiting-corner lamp.
  { x: -1.5, y: 3.55, z: 6.5, intensity: 30, distance: 22, color: 0xd6e6f2, spot: { angle: 1.0, penumbra: 0.7 }, shadow: true },
  { x: 1, y: 1.5, z: 6.2, intensity: 3.4, distance: 4.6, color: 0xffcf9e },
  { x: -3.3, y: 1.7, z: 9.05, intensity: 3.2, distance: 5.2, color: 0xffd9b4 },
  { x: 2.3, y: 2.1, z: 7.2, intensity: 2.4, distance: 4.4, color: 0xffd7b0 },
  // Corridor: powered tubes, one of them failing.
  { x: -2, y: 3.45, z: 0.5, intensity: 14, distance: 10, color: 0xbcd4e4, powered: true, spot: { angle: 0.9, penumbra: 0.6 } },
  { x: -2, y: 3.45, z: -4.2, intensity: 14, distance: 10, color: 0xbcd4e4, powered: true, flicker: true },
  // Control: room wash plus console and terminal glow.
  { x: -2.5, y: 3.5, z: -9, intensity: 38, distance: 20, color: 0xc2d8e8, spot: { angle: 1.05, penumbra: 0.7 }, shadow: true },
  { x: -5.4, y: 1.45, z: -8.0, intensity: 5.2, distance: 5.2, color: 0x6fe0c0 },
  { x: 0.6, y: 1.5, z: -10.4, intensity: 3.4, distance: 4.4, color: 0xd9b26a },
  { x: -2.6, y: 1.3, z: -13.5, intensity: 2.6, distance: 4.0, color: 0xffd9b4 },
  // Equipment room: cold service light with a green instrument glow.
  { x: -5.7, y: 3.4, z: -2.1, intensity: 18, distance: 12, color: 0xbfe6d8, spot: { angle: 0.95, penumbra: 0.65 } },
  { x: -6.7, y: 1.4, z: -5.0, intensity: 2.6, distance: 3.8, color: 0x6fe0c0 },
  // Archive: warm reading light.
  { x: 7.4, y: 3.4, z: -11.4, intensity: 20, distance: 13, color: 0xffd9b4, spot: { angle: 1.0, penumbra: 0.7 }, shadow: true },
  { x: 7.9, y: 1.4, z: -12.5, intensity: 2.8, distance: 4.2, color: 0xffe4c0 },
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

/** Zone by room bounds; the corridor is narrow, so its x range is decisive. */
export function zoneAt(x: number, z: number): ZoneId {
  if (x < -3.2 && z >= -5.6 && z <= 1.4) return 'equipment';
  if (x > 4.8 && z <= -8.0) return 'archive';
  if (z >= 2) return 'reception';
  if (z >= -6) return 'corridor';
  return 'control';
}

export const FLOOR = { x: 0.7, z: -1.5, width: 18.6, depth: 27.8 } as const;
