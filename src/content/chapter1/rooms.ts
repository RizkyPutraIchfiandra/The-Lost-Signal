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
const WALL_DARK = WALL;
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
const SAFETY_RED = 0x7d3330;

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

/** Typed keyboard and mouse beside a terminal. */
function keyboard(x: number, z: number, y: number, w = 0.42): readonly BoxSpec[] {
  return [
    trim(x, z, y, w, 0.025, 0.15, 0x2a3239, { surface: 'metal', roughness: 0.6 }),
    trim(x, z, y + 0.016, w - 0.05, 0.006, 0.115, 0x151b20),
    trim(x + w / 2 + 0.09, z + 0.01, y, 0.06, 0.03, 0.1, 0x2a3239),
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

const SKIRT = 0x0c1218;

/** Skirting along a wall face that runs east-west, at depth `z`. */
function skirtX(x1: number, x2: number, z: number): readonly BoxSpec[] {
  return [trim((x1 + x2) / 2, z, 0.07, Math.abs(x2 - x1), 0.14, 0.04, SKIRT, { roughness: 0.6 })];
}

/** Skirting along a wall face that runs north-south, at `x`. */
function skirtZ(x: number, z1: number, z2: number): readonly BoxSpec[] {
  return [trim(x, (z1 + z2) / 2, 0.07, 0.04, 0.14, Math.abs(z2 - z1), SKIRT, { roughness: 0.6 })];
}

/**
 * Wooden frame with a printed picture, hung on the wall named by `wall`
 * (the picture faces into the room). `x`/`z` is the frame's back on the wall face.
 */
function framedPicture(x: number, z: number, y: number, wall: 'N' | 'S' | 'E' | 'W'): readonly BoxSpec[] {
  const alongX = wall === 'N' || wall === 'S';
  const into = wall === 'S' || wall === 'E' ? -1 : 1;
  const w = 0.72;
  const h = 0.92;
  const frameX = alongX ? x : x + 0.02 * into;
  const frameZ = alongX ? z + 0.02 * into : z;
  const picX = alongX ? x : x + 0.045 * into;
  const picZ = alongX ? z + 0.045 * into : z;
  return [
    trim(frameX, frameZ, y, alongX ? w : 0.04, h, alongX ? 0.04 : w, 0x2a1d12, { surface: 'wood', roughness: 0.55 }),
    trim(picX, picZ, y, alongX ? w - 0.1 : 0.012, h - 0.1, alongX ? 0.012 : w - 0.1, 0xffffff, {
      surface: 'painting',
      roughness: 0.75,
    }),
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
  body(-8.4, -2.1, 0.4, WALL_HEIGHT, 7.0, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
  body(-5.8, -5.8, 5.6, WALL_HEIGHT, 0.4, WALL_DARK, { y: WALL_TOP, surface: 'wallDark' }),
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
  // The equipment bay is plant space: bare concrete slab, no tile grid.
  trim(-5.7, -2.1, 3.9, 5.4, 0.2, 7.0, CEILING, { surface: 'concrete' }),
  // Office rooms have a suspended tile ceiling (painted in textures.ts), so
  // the old exposed steel ribs are gone.

  // Furniture and clutter are real models in `props.ts`. The boxes below are
  // the built-in fixtures: counters, consoles, boards, services and trim, all
  // placed against the CURRENT wall faces (an earlier pass left many of them
  // on walls that had since moved, so they floated in the middle of rooms).

  // Door heads: fill the wall above each full-height opening.
  trim(-2, 2, 3.085, 2.0, 1.43, 0.4, WALL, { surface: 'wallDark' }),
  trim(-2, -6, 3.085, 2.0, 1.43, 0.4, WALL, { surface: 'wallDark' }),
  trim(-2.0, -6.0, 2.32, 1.84, 0.1, 0.46, WALL_DARK, { surface: 'wallDark' }),

  // --- Reception counter. Nothing crosses the sign-in marker at (0.9, 6.1). ---
  body(1, 6.2, 2.4, 1.05, 0.9, PROP, { surface: 'wood', roughness: 0.6 }),
  trim(1, 6.69, 0.53, 2.44, 1.02, 0.08, WOOD, { surface: 'wood', roughness: 0.6 }),
  trim(1, 6.2, 1.065, 2.58, 0.05, 1.04, WOOD, { surface: 'wood' }),
  trim(1, 6.69, 0.06, 2.3, 0.12, 0.16, 0x171f26),
  ...keyboard(1.75, 5.88, 1.1, 0.36),

  // Waiting corner: the coffee table is a model (props.ts); a magazine on it.
  trim(-3.6, 10.3, 0.53, 0.3, 0.02, 0.22, PAPER, { surface: 'paper', rotationY: 0.3 }),
  // Rug under the waiting corner.
  trim(-4.1, 10.7, 0.009, 2.8, 0.014, 2.2, 0x2a3036, { surface: 'fabric' }),

  // Closure-notice board on the east wall, around the evidence marker.
  trim(5.975, 8.0, 1.6, 0.04, 0.9, 1.3, 0x3a2f22, { surface: 'wood' }),
  trim(5.95, 8.0, 1.55, 0.012, 0.6, 0.45, PAPER, { surface: 'paper' }),
  trim(5.95, 7.55, 1.75, 0.012, 0.3, 0.24, PAPER_COOL, { surface: 'paper' }),
  trim(5.95, 8.45, 1.82, 0.012, 0.22, 0.3, 0xd8cdb4, { surface: 'paper' }),
  // Staff noticeboard on the south wall.
  trim(-1.2, 11.975, 1.9, 1.3, 0.8, 0.04, 0x3a2f22, { surface: 'wood' }),
  trim(-1.45, 11.95, 2.0, 0.24, 0.3, 0.012, PAPER, { surface: 'paper' }),
  trim(-1.14, 11.95, 1.92, 0.3, 0.22, 0.012, PAPER_COOL, { surface: 'paper' }),
  trim(-0.86, 11.95, 2.04, 0.2, 0.26, 0.012, 0xcfc7b2, { surface: 'paper' }),
  trim(-1.28, 11.95, 1.7, 0.36, 0.18, 0.012, 0xd8cdb4, { surface: 'paper' }),
  // Wall vent high on the south wall.
  trim(1.6, 11.975, 2.9, 0.9, 0.55, 0.05, 0x0d1418),
  ...[3.08, 2.9, 2.72].map((y) => trim(1.6, 11.95, y, 0.78, 0.03, 0.04, 0x3a4a58)),
  // Evacuation plan on the west wall.
  trim(-5.77, 4.55, 1.8, 0.06, 0.8, 1.1, 0x3a3428),
  trim(-5.73, 4.55, 1.8, 0.02, 0.7, 1.0, 0xa9b0ae, { surface: 'paper' }),
  trim(-5.71, 4.3, 1.92, 0.015, 0.03, 0.45, 0x3f4c56),
  trim(-5.71, 4.85, 1.7, 0.015, 0.04, 0.34, 0x8d2f2b),
  // Entry mat at the corridor mouth.
  trim(-2, 2.6, 0.009, 1.3, 0.014, 0.7, 0x1b232b, { surface: 'fabric' }),

  // --- Corridor services ---
  { x: -2.85, z: -4.6, y: 2.5, width: 0.25, depth: 2.2, height: 0.35, color: PROP_DARK, surface: 'metal', solid: false },
  { x: -1.15, z: 0.4, y: 2.4, width: 0.25, depth: 1.4, height: 0.3, color: PROP_DARK, surface: 'metal', solid: false },
  { x: -1.18, z: -2.0, y: 2.2, width: 0.07, depth: 7.4, height: 0.07, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -1.18, z: 1.4, y: 2.0, width: 0.07, depth: 0.07, height: 1.1, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -1.18, z: -5.4, y: 2.0, width: 0.07, depth: 0.07, height: 1.1, color: 0x3a4a58, roughness: 0.35, metalness: 0.5, solid: false },
  { x: -1.16, z: -0.6, y: 1.5, width: 0.14, depth: 0.4, height: 0.5, color: PROP_DARK, surface: 'metal', solid: false },
  { x: -2.81, z: -2.4, y: 1.5, width: 0.02, depth: 0.74, height: 0.9, color: 0x161007, emissive: 0x8a6a2a, emissiveIntensity: 0.35, solid: false },
  // First aid box, key cabinet and low pipes.
  { x: -1.25, z: -3.3, y: 1.55, width: 0.09, height: 0.34, depth: 0.42, color: 0xc2c9cc, solid: false },
  { x: -1.3, z: -3.3, y: 1.55, width: 0.02, height: 0.2, depth: 0.05, color: 0x8d2f2b, solid: false },
  { x: -1.3, z: -3.3, y: 1.55, width: 0.02, height: 0.05, depth: 0.2, color: 0x8d2f2b, solid: false },
  { x: -2.75, z: -1.1, y: 1.45, width: 0.1, height: 0.42, depth: 0.34, color: 0x3a3428, surface: 'wood', solid: false },
  { x: -2.69, z: -1.1, y: 1.45, width: 0.02, height: 0.3, depth: 0.24, color: 0x2b333b, solid: false },
  { x: -2.74, z: -3.6, y: 0.4, width: 0.08, height: 0.08, depth: 3.2, color: STEEL, roughness: 0.4, metalness: 0.5, solid: false },
  { x: -2.74, z: -5.25, y: 1.6, width: 0.08, height: 2.4, depth: 0.08, color: STEEL, roughness: 0.4, metalness: 0.5, solid: false },
  { x: -2.74, z: -5.25, y: 0.85, width: 0.14, height: 0.06, depth: 0.14, color: 0x7d8794, solid: false },
  { x: -1.23, z: 0.2, y: 1.75, width: 0.032, height: 0.46, depth: 0.36, color: 0x3a424a, solid: false },
  { x: -1.21, z: 0.2, y: 1.75, width: 0.012, height: 0.42, depth: 0.32, color: PAPER, surface: 'paper', solid: false },
  // Smoke detector, flush with the ceiling.
  { x: -2, z: -3.5, y: 3.77, width: 0.16, height: 0.06, depth: 0.16, color: 0xd8d3c6, solid: false },
  { x: -1.45, z: -3.0, y: 0.02, width: 0.05, height: 0.04, depth: 4.2, color: 0x141a1f, solid: false },
  // Wayfinding signs on the door heads, on the corridor side of each wall.
  { x: -2, z: 1.775, y: 2.6, width: 1.34, depth: 0.05, height: 0.4, color: 0x0a1216, solid: false },
  { x: -2, z: 1.745, y: 2.6, width: 1.16, depth: 0.02, height: 0.16, color: 0x0d1a1c, emissive: COOL_LIGHT, emissiveIntensity: 0.35, solid: false },
  { x: -2, z: -5.775, y: 2.6, width: 1.34, depth: 0.05, height: 0.4, color: 0x0a1216, solid: false },
  { x: -2, z: -5.745, y: 2.6, width: 1.16, depth: 0.02, height: 0.16, color: 0x0d1a1c, emissive: COOL_LIGHT, emissiveIntensity: 0.35, solid: false },
  // Corridor mouth: jambs and a header make the opening read as a door.
  trim(-2.86, 2.0, 1.15, 0.12, 2.3, 0.42, 0x202a33, { surface: 'metal' }),
  trim(-1.14, 2.0, 1.15, 0.12, 2.3, 0.42, 0x202a33, { surface: 'metal' }),
  trim(-2.0, 2.0, 2.32, 1.84, 0.1, 0.46, WALL_DARK, { surface: 'wallDark' }),
  // Fuse panel housing, hinge strap and warning label.
  trim(-2.87, -2.4, 1.5, 0.16, 0.94, 0.72, 0x26313b, { surface: 'metal', metalness: 0.3 }),
  trim(-2.78, -2.4, 1.84, 0.05, 0.16, 0.5, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.3 }),
  trim(-2.79, -2.72, 1.5, 0.05, 0.2, 0.03, STEEL, { metalness: 0.4 }),
  trim(-2.79, -2.08, 1.5, 0.05, 0.2, 0.03, STEEL, { metalness: 0.4 }),

  // --- Equipment room: switchgear, bench and services. ---
  ...cabinet(-7.3, -5.38, 1.1, 2.0, 0.55, 0x3a4753, 4, 1),
  ...cabinet(-6.1, -5.38, 1.1, 2.0, 0.55, 0x3a4753, 4, 1),
  trim(-6.7, -5.08, 1.86, 2.34, 0.06, 0.06, 0x1a222a, { surface: 'metal' }),
  trim(-6.7, -5.04, 1.72, 1.9, 0.03, 0.02, ACCENT, { emissive: ACCENT, emissiveIntensity: 0.35 }),
  pipe(-8.1, -3.4, 1.9, 3.6, 0.06, STEEL, 'y', { metalness: 0.45 }),
  pipe(-8.1, 0.4, 1.9, 3.6, 0.06, STEEL, 'y', { metalness: 0.45 }),
  pipe(-8.1, -1.5, 3.5, 3.6, 0.055, STEEL, 'z', { metalness: 0.45 }),
  pipe(-8.1, -1.5, 2.9, 3.6, 0.045, 0x7d5a3c, 'z', { surface: 'rusted' }),
  pipe(-8.1, -1.5, 2.3, 3.6, 0.045, 0x7d5a3c, 'z', { surface: 'rusted' }),
  pipe(-5.5, -5.5, 2.7, 3.0, 0.04, STEEL, 'x', { metalness: 0.45 }),
  // Workbench: legs-and-top bench with a lower shelf.
  body(-4.7, -0.6, 1.9, 0.9, 0.72, WOOD, { surface: 'wood', roughness: 0.7 }),
  trim(-4.7, -0.6, 0.92, 1.98, 0.05, 0.8, 0x5c4a36, { surface: 'wood' }),
  // Oil stain under the generator.
  trim(-7.2, 0.5, 0.006, 1.3, 0.01, 0.9, 0x10151a),
  // Wall ladder and safety sign.
  ...[0, 0.42].map((offset) => pipe(-8.14, -1.1 + offset, 1.6, 3.1, 0.03, STEEL, 'y', { metalness: 0.4 })),
  ...[0.4, 0.9, 1.4, 1.9, 2.4, 2.9].map((y) =>
    trim(-8.14, -0.89, y, 0.04, 0.03, 0.44, STEEL, { metalness: 0.4 }),
  ),
  trim(-8.18, -4.4, 2.0, 0.02, 0.5, 0.6, 0xd8cdb4, { surface: 'poster' }),
  trim(-8.165, -4.4, 2.0, 0.01, 0.3, 0.4, SAFETY_RED),
  ...ceilingLamp(-5.7, -2.1, 3.72, 0xbfe6d8, 1.1),
  ...ceilingLamp(-5.7, 0.2, 3.72, 0xbfe6d8, 0.9),

  // --- Archive room: index cabinet and desk dressing; racks are models. ---
  body(6.65, -8.85, 1.7, 0.98, 0.62, 0x3c4650, { surface: 'metal', metalness: 0.25 }),
  trim(6.65, -8.85, 1.01, 1.78, 0.05, 0.7, 0x2c353d, { surface: 'metal' }),
  ...[0, 1, 2, 3].flatMap((row) =>
    [0, 1, 2, 3].flatMap((col) => [
      trim(6.2 + col * 0.3, -9.17, 0.18 + row * 0.22, 0.27, 0.2, 0.02, 0x46525c, { surface: 'metal' }),
      trim(6.2 + col * 0.3, -9.19, 0.18 + row * 0.22, 0.16, 0.022, 0.02, PAPER, { surface: 'paper' }),
    ]),
  ),
  ...keyboard(7.2, -12.6, 0.805),
  trim(7.2, -9.2, 0.009, 2.2, 0.014, 1.4, 0x232a31, { surface: 'fabric' }),

  // --- Control room fixtures ---
  // Receiver console.
  body(-5.4, -8.2, 2.6, 1.15, 1, PROP, { surface: 'metal', roughness: 0.5, metalness: 0.25 }),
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
  // Archive terminal pedestal; its screen is a model.
  body(0.6, -10.6, 1.8, 1.25, 0.85, PROP, { surface: 'metal', roughness: 0.5, metalness: 0.25 }),
  ...keyboard(0.6, -10.3, 1.265),
  // Wall display beside the maintenance note.
  trim(-6.79, -8.6, 2.0, 0.06, 1.0, 1.5, 0x1b232b, { surface: 'metal' }),
  trim(-6.75, -8.6, 2.0, 0.02, 0.86, 1.36, 0x505050, { surface: 'screen', emissive: 0x9fe0d0, emissiveIntensity: 0.6, roughness: 0.3 }),
  // Monitor wall along the north wall.
  ...[-3.3, -1.6, 0.1].flatMap((x, index) => [
    trim(x, -14.92, 1.95, 0.9, 0.62, 0.12, 0x1b232b, { surface: 'metal' }),
    trim(x, -14.85, 1.95, 0.78, 0.5, 0.02, 0x505050, {
      surface: 'screen',
      emissive: index === 1 ? 0xffd9a0 : 0x9fe8d0,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    }),
    trim(x, -14.9, 1.56, 1.05, 0.06, 0.2, 0x2a3239, { surface: 'metal' }),
  ]),
  // Chart table with maps.
  body(-2.6, -13.55, 2.2, 0.86, 1.15, WOOD, { surface: 'wood', roughness: 0.7 }),
  trim(-2.6, -13.55, 0.88, 2.3, 0.05, 1.24, 0x5c4a36, { surface: 'wood' }),
  // Map sheet is aged and matte, so lamp light no longer blows it out white.
  trim(-2.4, -13.45, 0.91, 1.4, 0.01, 0.8, 0x8f8a7a, { surface: 'paper', roughness: 0.95, rotationY: 0.03 }),
  trim(-2.05, -13.3, 0.917, 0.5, 0.004, 0.32, 0xb6c0c4, { surface: 'paper' }),
  // Instrument rack on the east wall with status LEDs.
  body(3.95, -13.9, 0.72, 1.9, 0.8, 0x2a343e, { surface: 'metal', metalness: 0.3 }),
  ...[0.3, 0.62, 0.94, 1.26, 1.58].map((y) =>
    trim(3.57, -13.9, y, 0.04, 0.24, 0.66, 0x3a4753, { surface: 'metal' }),
  ),
  ...[0.36, 0.71, 1.03, 1.35].map((y) =>
    trim(3.545, -13.72, y, 0.03, 0.03, 0.03, 0x6fe0c0, { emissive: 0x6fe0c0, emissiveIntensity: 1.3 }),
  ),
  trim(3.545, -14.06, 1.5, 0.03, 0.03, 0.03, 0xd9b26a, { emissive: 0xd9b26a, emissiveIntensity: 1.1 }),
  // Framed prints, one image per frame (painted in textures.ts).
  ...framedPicture(-4.0, 11.98, 1.75, 'S'),
  ...framedPicture(-5.78, 8.6, 1.8, 'W'),
  ...framedPicture(2.4, -14.98, 1.85, 'N'),
  ...framedPicture(7.4, -8.22, 1.8, 'S'),
  ...framedPicture(4.38, -7.4, 1.8, 'E'),
  trim(-4.3, -14.4, 0.009, 1.7, 0.014, 1.2, 0x232a31, { surface: 'fabric' }),

  // --- Skirting boards on every current wall face, broken at doorways. ---
  ...skirtX(-5.8, -3.0, 2.22),
  ...skirtX(-1.0, 6.0, 2.22),
  ...skirtX(-5.8, 6.0, 11.98),
  ...skirtZ(5.98, 2.2, 12.0),
  ...skirtZ(-5.78, 2.2, 12.0),
  ...skirtZ(-2.78, -5.8, -0.2),
  ...skirtZ(-2.78, 1.2, 1.8),
  ...skirtZ(-1.22, -5.8, 1.8),
  ...skirtX(-6.8, -3.0, -6.22),
  ...skirtX(-1.0, 4.4, -6.22),
  ...skirtX(-6.8, 4.4, -14.98),
  ...skirtZ(-6.78, -15.0, -6.2),
  ...skirtZ(4.38, -15.0, -11.6),
  ...skirtZ(4.38, -9.6, -6.2),
  ...skirtX(4.8, 9.6, -14.58),
  ...skirtX(4.8, 9.6, -8.22),
  ...skirtZ(9.58, -14.6, -8.2),
  ...skirtZ(-8.18, -5.6, 1.4),
  ...skirtX(-8.2, -3.2, -5.58),
  ...skirtX(-8.2, -3.2, 1.38),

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
  // Fewer lights: every light is paid by every pixel of every lit material.
  { x: 3.6, y: 2.6, z: 8.4, intensity: 2.2, distance: 6.0, color: 0xffd7b0 },
  // Corridor: powered tubes, one of them failing.
  { x: -2, y: 3.45, z: 0.5, intensity: 14, distance: 10, color: 0xbcd4e4, powered: true, spot: { angle: 0.9, penumbra: 0.6 } },
  { x: -2, y: 3.45, z: -4.2, intensity: 14, distance: 10, color: 0xbcd4e4, powered: true, flicker: true },
  // Control: room wash plus console and terminal glow.
  { x: -2.5, y: 3.5, z: -9, intensity: 26, distance: 20, color: 0xc2d8e8, spot: { angle: 1.05, penumbra: 0.7 }, shadow: true },
  { x: -5.4, y: 1.6, z: -7.6, intensity: 2.4, distance: 4.5, color: 0x6fe0c0 },
  // Equipment room: cold service light with a green instrument glow.
  { x: -5.7, y: 3.4, z: -2.1, intensity: 18, distance: 12, color: 0xbfe6d8, spot: { angle: 0.95, penumbra: 0.65 } },
  // Archive: warm reading light.
  { x: 7.4, y: 3.4, z: -11.4, intensity: 20, distance: 13, color: 0xffd9b4, spot: { angle: 1.0, penumbra: 0.7 }, shadow: true },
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
    x: 5.93, y: 1.55, z: 8.0, width: 0.06, height: 0.6, depth: 0.45,
  },
  {
    id: 'reception-recorder',
    label: 'Reception recorder',
    audioLogId: 'audio-reception-2341',
    details: [],
    x: 1.5, y: 1.17, z: 6.4, width: 0.32, height: 0.16, depth: 0.24,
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
    x: 1.0, y: 0.87, z: -7.0, width: 0.32, height: 0.16, depth: 0.24,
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
