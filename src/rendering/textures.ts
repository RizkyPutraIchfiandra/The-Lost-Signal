import * as THREE from 'three';

/**
 * Procedural surface set. Generated in code so the pack ships no image assets;
 * returns null outside a browser (unit tests create the world without canvas).
 */
export type SurfaceKind =
  | 'wall'
  | 'wallDark'
  | 'floor'
  | 'ceiling'
  | 'concrete'
  | 'wood'
  | 'metal'
  | 'rusted'
  | 'paper'
  | 'fabric'
  | 'poster'
  | 'painting'
  | 'screen';

export interface SurfaceTextures {
  readonly map: THREE.Texture;
  readonly roughnessMap: THREE.Texture;
  readonly normalMap: THREE.Texture;
  /** Multiplied with the albedo; photo textures are tinted to the palette. */
  readonly tint: number;
}

/**
 * Photoscanned CC0 surfaces from Poly Haven (see ASSET_CREDITS.md), stored in
 * `public/textures/<id>/{diff,nor,rough}.jpg`. Kinds without an entry keep the
 * procedural canvas texture below.
 */
const PHOTO_SURFACES: Partial<Record<SurfaceKind, { readonly id: string; readonly tint: number }>> = {
  // Both wallpapers (Halloween) and the drop ceiling are painted in code below.
  floor: { id: 'old_linoleum_flooring_01', tint: 0x5e6266 },
  concrete: { id: 'concrete_floor_worn_001', tint: 0xb4b4b0 },
  wood: { id: 'wood_table_worn', tint: 0xd8d0c8 },
  metal: { id: 'blue_metal_plate', tint: 0x9aa6a4 },
  rusted: { id: 'rusty_metal_02', tint: 0xffffff },
};

let textureLoader: THREE.TextureLoader | null = null;

function photoTextures(id: string, tint: number): SurfaceTextures {
  textureLoader ??= new THREE.TextureLoader();
  const base = `${import.meta.env.BASE_URL}textures/${id}/`;
  const load = (name: string, srgb: boolean): THREE.Texture => {
    const texture = textureLoader!.load(`${base}${name}.jpg`);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  return { map: load('diff', true), roughnessMap: load('rough', false), normalMap: load('nor', false), tint };
}

/** Metres of surface covered by one texture repeat. */
export const SURFACE_TILE = 2.2;

interface SurfacePaint {
  readonly base: string;
  readonly rough: number;
  /** Strength of the generated normal map. */
  readonly bump: number;
  readonly stains: number;
  readonly streaks: number;
  readonly grain: 'none' | 'wood' | 'brushed' | 'tile';
  readonly rust?: number;
}

const PAINTS: Record<SurfaceKind, SurfacePaint> = {
  wall: { base: '#3a4652', rough: 0.82, bump: 0.9, stains: 7, streaks: 26, grain: 'none' },
  wallDark: { base: '#2d3844', rough: 0.84, bump: 0.9, stains: 8, streaks: 24, grain: 'none' },
  floor: { base: '#1b222a', rough: 0.78, bump: 1.1, stains: 9, streaks: 12, grain: 'tile' },
  ceiling: { base: '#222b33', rough: 0.9, bump: 0.6, stains: 10, streaks: 18, grain: 'none' },
  concrete: { base: '#3c4045', rough: 0.92, bump: 1.3, stains: 12, streaks: 30, grain: 'none' },
  wood: { base: '#5a4632', rough: 0.62, bump: 0.7, stains: 2, streaks: 8, grain: 'wood' },
  metal: { base: '#5d6a76', rough: 0.34, bump: 0.5, stains: 2, streaks: 55, grain: 'brushed' },
  rusted: { base: '#5a4a3c', rough: 0.72, bump: 1.0, stains: 10, streaks: 26, grain: 'brushed', rust: 22 },
  paper: { base: '#c6c0b0', rough: 0.86, bump: 0.4, stains: 3, streaks: 6, grain: 'none' },
  fabric: { base: '#3a4450', rough: 0.95, bump: 1.0, stains: 2, streaks: 10, grain: 'none' },
  poster: { base: '#b6a98f', rough: 0.8, bump: 0.5, stains: 5, streaks: 8, grain: 'none' },
  painting: { base: '#6d7a6c', rough: 0.7, bump: 0.3, stains: 0, streaks: 0, grain: 'none' },
  screen: { base: '#061012', rough: 0.3, bump: 0.1, stains: 0, streaks: 0, grain: 'none' },
};

/** Deterministic PRNG so every load produces the same wear. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 512 px per 2.2 m tile: sharp enough at arm's length without blurry walls.
const SIZE = 512;

function canvas(size = SIZE): HTMLCanvasElement {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  return element;
}

function splotch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function paintHeight(paint: SurfacePaint, random: () => number): HTMLCanvasElement {
  const element = canvas();
  const ctx = element.getContext('2d');
  if (ctx === null) return element;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, SIZE, SIZE);

  const add = (value: number, alpha: number): void => {
    const tone = Math.min(Math.max(128 + value, 0), 255);
    ctx.fillStyle = `rgba(${tone},${tone},${tone},${alpha})`;
  };

  for (let index = 0; index < 7000; index += 1) {
    add((random() - 0.5) * paint.bump * 90, 0.16);
    ctx.fillRect(random() * SIZE, random() * SIZE, 1 + random() * 2, 1 + random() * 2);
  }

  if (paint.grain === 'wood') {
    for (let index = 0; index < 40; index += 1) {
      const y = random() * SIZE;
      add((random() - 0.5) * 40, 0.5);
      ctx.fillRect(0, y, SIZE, 0.6 + random() * 1.8);
    }
  } else if (paint.grain === 'brushed') {
    for (let index = 0; index < 90; index += 1) {
      const y = random() * SIZE;
      add((random() - 0.5) * 26, 0.4);
      ctx.fillRect(0, y, SIZE, 0.5 + random() * 1.2);
    }
  } else if (paint.grain === 'tile') {
    ctx.fillStyle = '#6d6d6d';
    ctx.fillRect(0, SIZE / 2 - 1.5, SIZE, 3);
    ctx.fillRect(SIZE / 2 - 1.5, 0, 3, SIZE);
  }

  return element;
}

function paintAlbedo(
  surface: SurfaceKind,
  paint: SurfacePaint,
  random: () => number,
): { albedo: HTMLCanvasElement; rough: HTMLCanvasElement } {
  const albedo = canvas();
  const rough = canvas();
  const ctx = albedo.getContext('2d');
  const rctx = rough.getContext('2d');
  if (ctx === null || rctx === null) return { albedo, rough };

  ctx.fillStyle = paint.base;
  ctx.fillRect(0, 0, SIZE, SIZE);

  const roughTone = Math.round(paint.rough * 255);
  rctx.fillStyle = `rgb(${roughTone},${roughTone},${roughTone})`;
  rctx.fillRect(0, 0, SIZE, SIZE);

  // Broad discolouration, then sharper water stains.
  for (let index = 0; index < paint.stains; index += 1) {
    const radius = 28 + random() * 104;
    splotch(ctx, random() * SIZE, random() * SIZE, radius, 'rgba(20, 16, 12, 0.16)');
    const tone = Math.round((paint.rough + 0.08) * 255);
    splotch(rctx, random() * SIZE, random() * SIZE, radius, `rgba(${tone},${tone},${tone},0.4)`);
  }
  for (let index = 0; index < paint.streaks; index += 1) {
    const x = random() * SIZE;
    const length = 16 + random() * 140;
    ctx.strokeStyle = `rgba(10, 12, 14, ${(0.04 + random() * 0.08).toFixed(3)})`;
    ctx.lineWidth = 0.6 + random() * 1.4;
    ctx.beginPath();
    // Drips run downward from where they start, not toward the tile's top edge.
    const startY = random() * SIZE;
    ctx.moveTo(x, startY);
    ctx.lineTo(x + (random() - 0.5) * 6, startY + length);
    ctx.stroke();
  }

  if (paint.grain === 'tile') {
    ctx.strokeStyle = 'rgba(140, 160, 175, 0.16)';
    ctx.lineWidth = 2;
    for (const at of [0, SIZE / 2]) {
      ctx.beginPath();
      ctx.moveTo(at + 1, 0);
      ctx.lineTo(at + 1, SIZE);
      ctx.moveTo(0, at + 1);
      ctx.lineTo(SIZE, at + 1);
      ctx.stroke();
    }
  } else if (paint.grain === 'wood') {
    for (let index = 0; index < 46; index += 1) {
      const y = random() * SIZE;
      ctx.strokeStyle = `rgba(28, 18, 10, ${(0.05 + random() * 0.12).toFixed(3)})`;
      ctx.lineWidth = 0.7 + random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= SIZE; x += 16) {
        ctx.lineTo(x, y + Math.sin((x + index * 9) / 22) * 2.4);
      }
      ctx.stroke();
    }
  } else if (paint.grain === 'brushed') {
    for (let index = 0; index < 110; index += 1) {
      const y = random() * SIZE;
      // fillRect reads fillStyle; setting strokeStyle left these lines black.
      ctx.fillStyle = `rgba(210, 226, 236, ${(0.02 + random() * 0.05).toFixed(3)})`;
      ctx.fillRect(0, y, SIZE, 0.6);
    }
  }

  if (paint.rust !== undefined && paint.rust > 0) {
    for (let index = 0; index < paint.rust; index += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const radius = 8 + random() * 32;
      splotch(ctx, x, y, radius, 'rgba(120, 62, 28, 0.5)');
      splotch(ctx, x, y, radius * 0.6, 'rgba(86, 42, 18, 0.4)');
      const tone = 220;
      splotch(rctx, x, y, radius, `rgba(${tone},${tone},${tone},0.55)`);
    }
  }

  for (let index = 0; index < 2600; index += 1) {
    ctx.fillStyle = `rgba(${random() > 0.5 ? '210, 224, 232' : '8, 10, 12'}, ${(
      0.012 +
      random() * 0.03
    ).toFixed(3)})`;
    ctx.fillRect(random() * SIZE, random() * SIZE, 1.5, 1.5);
  }

  // Scratches: bright metal edges and dark paint chips.
  for (let index = 0; index < (surface === 'metal' || surface === 'rusted' ? 26 : 8); index += 1) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    ctx.strokeStyle =
      random() > 0.5 ? 'rgba(225, 235, 240, 0.18)' : 'rgba(12, 14, 16, 0.28)';
    ctx.lineWidth = 0.5 + random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (random() - 0.5) * 30, y + (random() - 0.5) * 30);
    ctx.stroke();
  }

  return { albedo, rough };
}

function normalFromHeight(height: HTMLCanvasElement): THREE.CanvasTexture | null {
  const ctx = height.getContext('2d');
  if (ctx === null) return null;
  const source = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const target = canvas();
  const tctx = target.getContext('2d');
  if (tctx === null) return null;
  const image = tctx.createImageData(SIZE, SIZE);
  const strength = 2.2;
  const at = (x: number, y: number): number =>
    source[((((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)) * 4)] ?? 128;

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx = (at(x + 1, y) - at(x - 1, y)) / 255;
      const dy = (at(x, y + 1) - at(x, y - 1)) / 255;
      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1;
      const length = Math.hypot(nx, ny, nz);
      const index = (y * SIZE + x) * 4;
      image.data[index] = ((nx / length) * 0.5 + 0.5) * 255;
      image.data[index + 1] = ((ny / length) * 0.5 + 0.5) * 255;
      image.data[index + 2] = ((nz / length) * 0.5 + 0.5) * 255;
      image.data[index + 3] = 255;
    }
  }
  tctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(target);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

interface PaintedSet {
  readonly albedo: HTMLCanvasElement;
  readonly rough: HTMLCanvasElement;
  readonly height: HTMLCanvasElement;
}

function paintedSet(): {
  set: PaintedSet;
  a: CanvasRenderingContext2D;
  r: CanvasRenderingContext2D;
  h: CanvasRenderingContext2D;
} | null {
  const set = { albedo: canvas(), rough: canvas(), height: canvas() };
  const a = set.albedo.getContext('2d');
  const r = set.rough.getContext('2d');
  const h = set.height.getContext('2d');
  if (a === null || r === null || h === null) return null;
  return { set, a, r, h };
}

/** Draws on all three layers at once, wrapping at the tile edge. */
function stain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
): void {
  for (const ox of [-SIZE, 0, SIZE]) {
    for (const oy of [-SIZE, 0, SIZE]) {
      const gradient = ctx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(x + ox - radius, y + oy - radius, radius * 2, radius * 2);
    }
  }
}

interface HalloweenPalette {
  readonly base: string;
  readonly stripe: string;
  readonly pin: string;
  /** Motif in the plain band: jack-o'-lanterns or bats. */
  readonly motif: 'pumpkin' | 'bat';
  readonly motifColor: string;
}

const HALLOWEEN_WALL_DARK: HalloweenPalette = {
  base: '#4a5a3e',
  stripe: '#3a4831',
  pin: '#8a4fa0',
  motif: 'bat',
  motifColor: '#0a0a0c',
};

/** Jack-o'-lantern: ribbed orange body, green stem, carved glowing face. */
function drawPumpkin(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, body: string): void {
  ctx.fillStyle = '#3f5a24';
  ctx.fillRect(cx - size * 0.08, cy - size * 0.62, size * 0.16, size * 0.22);
  ctx.fillStyle = body;
  for (const [ox, rx] of [
    [-0.32, 0.36],
    [0.32, 0.36],
    [0, 0.42],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(cx + ox * size, cy, rx * size, 0.44 * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,40,10,0.6)';
  ctx.lineWidth = 1.5;
  for (const ox of [-0.18, 0.18]) {
    ctx.beginPath();
    ctx.ellipse(cx + ox * size, cy, 0.14 * size, 0.42 * size, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Carved face, lit from inside.
  ctx.fillStyle = '#2a1405';
  for (const ox of [-0.22, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(cx + ox * size - size * 0.09, cy - size * 0.02);
    ctx.lineTo(cx + ox * size, cy - size * 0.18);
    ctx.lineTo(cx + ox * size + size * 0.09, cy - size * 0.02);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.3, cy + size * 0.1);
  for (let tooth = 0; tooth <= 6; tooth += 1) {
    const x = cx - size * 0.3 + (tooth / 6) * size * 0.6;
    ctx.lineTo(x, cy + size * (tooth % 2 === 0 ? 0.1 : 0.17));
  }
  ctx.quadraticCurveTo(cx, cy + size * 0.38, cx - size * 0.3, cy + size * 0.1);
  ctx.fill();
}

/** Bat silhouette with scalloped wings. */
function drawBat(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size * 0.12);
  ctx.lineTo(cx - size * 0.06, cy - size * 0.22);
  ctx.lineTo(cx - size * 0.1, cy - size * 0.1);
  ctx.quadraticCurveTo(cx - size * 0.35, cy - size * 0.3, cx - size * 0.6, cy - size * 0.05);
  ctx.quadraticCurveTo(cx - size * 0.45, cy - size * 0.02, cx - size * 0.4, cy + size * 0.12);
  ctx.quadraticCurveTo(cx - size * 0.3, cy + size * 0.02, cx - size * 0.2, cy + size * 0.14);
  ctx.quadraticCurveTo(cx - size * 0.1, cy + size * 0.04, cx, cy + size * 0.2);
  ctx.quadraticCurveTo(cx + size * 0.1, cy + size * 0.04, cx + size * 0.2, cy + size * 0.14);
  ctx.quadraticCurveTo(cx + size * 0.3, cy + size * 0.02, cx + size * 0.4, cy + size * 0.12);
  ctx.quadraticCurveTo(cx + size * 0.45, cy - size * 0.02, cx + size * 0.6, cy - size * 0.05);
  ctx.quadraticCurveTo(cx + size * 0.35, cy - size * 0.3, cx + size * 0.1, cy - size * 0.1);
  ctx.lineTo(cx + size * 0.06, cy - size * 0.22);
  ctx.closePath();
  ctx.fill();
}

/** Cobweb across one corner of the tile, drawn on albedo and height. */
function drawWeb(ctx: CanvasRenderingContext2D, x: number, y: number, reach: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  const spokes = 6;
  for (let spoke = 0; spoke <= spokes; spoke += 1) {
    const angle = (spoke / spokes) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    ctx.stroke();
  }
  for (let ring = 1; ring <= 5; ring += 1) {
    const radius = (ring / 5) * reach;
    ctx.beginPath();
    for (let spoke = 0; spoke <= spokes; spoke += 1) {
      const angle = (spoke / spokes) * (Math.PI / 2);
      const sag = spoke === 0 || spoke === spokes ? 1 : 0.9;
      const px = x + Math.cos(angle) * radius * sag;
      const py = y + Math.sin(angle) * radius * sag;
      if (spoke === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

/**
 * Haunted-house wallpaper for the Halloween chapter: damask-dark stripes with
 * a copper pinstripe, a motif band (jack-o'-lanterns or bats), roll seams,
 * cobwebs and damp stains. Motifs stay inside their cell so the tile repeats
 * without cut shapes. One tile covers 2.2 m.
 */
function paintHalloween(palette: HalloweenPalette, random: () => number): PaintedSet | null {
  const layers = paintedSet();
  if (layers === null) return null;
  const { set, a, r, h } = layers;
  const period = SIZE / 4;

  a.fillStyle = palette.base;
  a.fillRect(0, 0, SIZE, SIZE);
  r.fillStyle = '#c4c4c4';
  r.fillRect(0, 0, SIZE, SIZE);
  h.fillStyle = '#808080';
  h.fillRect(0, 0, SIZE, SIZE);

  for (let x = 0; x < SIZE; x += period) {
    a.fillStyle = palette.stripe;
    a.fillRect(x + period * 0.62, 0, period * 0.3, SIZE);
    a.fillStyle = palette.pin;
    a.fillRect(x + period * 0.58, 0, 2, SIZE);
    a.fillRect(x + period * 0.96, 0, 2, SIZE);
    h.fillStyle = '#8c8c8c';
    h.fillRect(x + period * 0.58, 0, 2, SIZE);
    // Motifs down the plain band, centred in each cell so none is cut.
    for (let y = 0; y < SIZE; y += period) {
      const cx = x + period * 0.3;
      const drawY = y + period * 0.5;
      if (palette.motif === 'pumpkin') {
        drawPumpkin(a, cx, drawY, period * 0.4, palette.motifColor);
        h.fillStyle = '#909090';
        h.beginPath();
        h.ellipse(cx, drawY, period * 0.16, period * 0.14, 0, 0, Math.PI * 2);
        h.fill();
      } else {
        drawBat(a, cx, drawY, period * 0.42, palette.motifColor);
        drawBat(h, cx, drawY, period * 0.42, '#909090');
      }
    }
  }

  // Paper fibre noise so flat areas are not plastic.
  const image = a.getImageData(0, 0, SIZE, SIZE);
  for (let index = 0; index < image.data.length; index += 4) {
    const n = (random() - 0.5) * 12;
    image.data[index] = (image.data[index] ?? 0) + n;
    image.data[index + 1] = (image.data[index + 1] ?? 0) + n;
    image.data[index + 2] = (image.data[index + 2] ?? 0) + n;
  }
  a.putImageData(image, 0, 0);

  // Damp stains: dark blooms only, no grey patches.
  for (let index = 0; index < 4; index += 1) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    stain(a, x, y, 40 + random() * 60, 'rgba(10,6,8,0.28)');
  }

  // Cobwebs in two corners of the tile.
  drawWeb(a, 0, 0, SIZE * 0.16, 'rgba(210,205,200,0.35)');
  drawWeb(h, 0, 0, SIZE * 0.16, '#9a9a9a');

  // Roll seams.
  for (let x = 0; x < SIZE; x += period) {
    a.fillStyle = 'rgba(0,0,0,0.45)';
    a.fillRect(x, 0, 1.5, SIZE);
    h.fillStyle = '#a8a8a8';
    h.fillRect(x + 1, 0, 2, SIZE);
  }
  return set;
}

// Every wall uses one paper (moss green, purple pin, bats), so rooms match.
function paintWallpaper(random: () => number): PaintedSet | null {
  return paintHalloween(HALLOWEEN_WALL_DARK, random);
}

function paintWallpaperDark(random: () => number): PaintedSet | null {
  return paintHalloween(HALLOWEEN_WALL_DARK, random);
}

/**
 * Suspended office ceiling: 0.55 m fissured mineral tiles in a grey T-bar
 * grid, with a few water-stained and one replaced tile.
 */
function paintDropCeiling(random: () => number): PaintedSet | null {
  const layers = paintedSet();
  if (layers === null) return null;
  const { set, a, r, h } = layers;
  const cell = SIZE / 4;
  const bar = 5;

  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = col * cell;
      const y = row * cell;
      const replaced = row === 2 && col === 1;
      a.fillStyle = replaced ? '#dedbd0' : '#cbc6b6';
      a.fillRect(x, y, cell, cell);
      h.fillStyle = '#707070';
      h.fillRect(x, y, cell, cell);
      r.fillStyle = '#f2f2f2';
      r.fillRect(x, y, cell, cell);
      // Fissures: short dark worm marks pressed into the tile.
      for (let index = 0; index < 160; index += 1) {
        const fx = x + bar + random() * (cell - bar * 2);
        const fy = y + bar + random() * (cell - bar * 2);
        const length = 1 + random() * 3;
        a.fillStyle = 'rgba(110,104,92,0.55)';
        a.fillRect(fx, fy, length, 1);
        h.fillStyle = '#4c4c4c';
        h.fillRect(fx, fy, length, 1);
      }
      // A bevel where the tile meets the grid.
      h.fillStyle = '#909090';
      h.fillRect(x + bar, y + bar, cell - bar * 2, 2);
      h.fillRect(x + bar, y + bar, 2, cell - bar * 2);
    }
  }

  // One faint leak per 2.2 m repeat; more reads as a pattern once tiled.
  stain(a, cell * 1.4, cell * 0.6, cell * 0.32, 'rgba(120,92,50,0.26)');

  // T-bar grid, drawn last so stains never cross it.
  for (let index = 0; index <= 4; index += 1) {
    const offset = index * cell - bar / 2;
    a.fillStyle = '#9a9c98';
    a.fillRect(offset, 0, bar, SIZE);
    a.fillRect(0, offset, SIZE, bar);
    h.fillStyle = '#e0e0e0';
    h.fillRect(offset, 0, bar, SIZE);
    h.fillRect(0, offset, SIZE, bar);
    r.fillStyle = '#7a7a7a';
    r.fillRect(offset, 0, bar, SIZE);
    r.fillRect(0, offset, SIZE, bar);
  }
  return set;
}

/** Flat roughness and height layers for images that have no relief. */
function flatLayers(
  layers: NonNullable<ReturnType<typeof paintedSet>>,
  rough: string,
): void {
  layers.r.fillStyle = rough;
  layers.r.fillRect(0, 0, SIZE, SIZE);
  layers.h.fillStyle = '#808080';
  layers.h.fillRect(0, 0, SIZE, SIZE);
}

/**
 * Faded framed print: a coastal landscape at dusk with a lighthouse, the
 * kind of picture hung in a 1970s station office. Mapped once per face.
 */
function paintPainting(random: () => number): PaintedSet | null {
  const layers = paintedSet();
  if (layers === null) return null;
  const { set, a } = layers;
  flatLayers(layers, '#b0b0b0');

  // Passe-partout mat, then the image window.
  a.fillStyle = '#d9d0bc';
  a.fillRect(0, 0, SIZE, SIZE);
  const m = SIZE * 0.08;
  const w = SIZE - m * 2;
  const sky = a.createLinearGradient(0, m, 0, m + w * 0.62);
  sky.addColorStop(0, '#3d5466');
  sky.addColorStop(0.6, '#b98a63');
  sky.addColorStop(1, '#e2b27a');
  a.fillStyle = sky;
  a.fillRect(m, m, w, w);
  // Sun low on the horizon.
  splotch(a, m + w * 0.68, m + w * 0.55, w * 0.16, 'rgba(255,214,150,0.85)');
  // Distant hills.
  a.fillStyle = '#4a5a58';
  a.beginPath();
  a.moveTo(m, m + w * 0.62);
  for (let x = 0; x <= w; x += w / 12) {
    a.lineTo(m + x, m + w * (0.5 + random() * 0.08));
  }
  a.lineTo(m + w, m + w * 0.62);
  a.closePath();
  a.fill();
  // Sea with light streaks.
  const sea = a.createLinearGradient(0, m + w * 0.62, 0, m + w);
  sea.addColorStop(0, '#5f7476');
  sea.addColorStop(1, '#223238');
  a.fillStyle = sea;
  a.fillRect(m, m + w * 0.62, w, w * 0.38);
  a.fillStyle = 'rgba(255,220,170,0.35)';
  for (let index = 0; index < 18; index += 1) {
    const y = m + w * (0.64 + random() * 0.3);
    a.fillRect(m + w * (0.5 + random() * 0.35), y, w * (0.04 + random() * 0.1), 2);
  }
  // Headland and lighthouse.
  a.fillStyle = '#1f2a2a';
  a.beginPath();
  a.moveTo(m, m + w * 0.58);
  a.quadraticCurveTo(m + w * 0.3, m + w * 0.6, m + w * 0.42, m + w);
  a.lineTo(m, m + w);
  a.closePath();
  a.fill();
  a.fillStyle = '#e6ddc8';
  a.fillRect(m + w * 0.17, m + w * 0.38, w * 0.05, w * 0.2);
  a.fillStyle = '#8d2f2b';
  a.fillRect(m + w * 0.17, m + w * 0.44, w * 0.05, w * 0.03);
  a.fillRect(m + w * 0.17, m + w * 0.51, w * 0.05, w * 0.03);
  a.fillStyle = '#2a2a2a';
  a.fillRect(m + w * 0.16, m + w * 0.35, w * 0.07, w * 0.03);
  splotch(a, m + w * 0.195, m + w * 0.365, w * 0.05, 'rgba(255,230,170,0.8)');
  // Age: yellowed varnish and foxing spots.
  a.fillStyle = 'rgba(180,150,90,0.12)';
  a.fillRect(0, 0, SIZE, SIZE);
  for (let index = 0; index < 14; index += 1) {
    splotch(a, random() * SIZE, random() * SIZE, 6 + random() * 14, 'rgba(120,90,50,0.18)');
  }
  return set;
}

/**
 * Monitor face: a phosphor oscilloscope trace, a carrier grid and rows of
 * status text, so a lit screen shows data instead of a flat colour card.
 */
function paintScreen(random: () => number): PaintedSet | null {
  const layers = paintedSet();
  if (layers === null) return null;
  const { set, a } = layers;
  flatLayers(layers, '#303030');

  a.fillStyle = '#0a1a1a';
  a.fillRect(0, 0, SIZE, SIZE);
  a.strokeStyle = 'rgba(120,220,200,0.18)';
  a.lineWidth = 1;
  for (let step = 0; step <= SIZE; step += SIZE / 10) {
    a.beginPath();
    a.moveTo(step, SIZE * 0.08);
    a.lineTo(step, SIZE * 0.62);
    a.stroke();
  }
  for (let step = SIZE * 0.08; step <= SIZE * 0.62; step += SIZE / 10) {
    a.beginPath();
    a.moveTo(0, step);
    a.lineTo(SIZE, step);
    a.stroke();
  }
  // Waveform with noise.
  a.strokeStyle = 'rgba(190,255,230,0.95)';
  a.lineWidth = 3;
  a.beginPath();
  for (let x = 0; x <= SIZE; x += 4) {
    const t = x / SIZE;
    const y =
      SIZE * 0.35 +
      Math.sin(t * Math.PI * 9) * SIZE * 0.1 * Math.sin(t * Math.PI * 1.3) +
      (random() - 0.5) * SIZE * 0.02;
    if (x === 0) a.moveTo(x, y);
    else a.lineTo(x, y);
  }
  a.stroke();
  // Status text rows.
  a.fillStyle = 'rgba(160,240,210,0.75)';
  for (let row = 0; row < 7; row += 1) {
    const y = SIZE * (0.68 + row * 0.042);
    let x = SIZE * 0.05;
    while (x < SIZE * 0.92) {
      const word = SIZE * (0.02 + random() * 0.08);
      a.fillRect(x, y, word, SIZE * 0.016);
      x += word + SIZE * 0.02;
      if (random() < 0.12) break;
    }
  }
  // Scanlines.
  a.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 0; y < SIZE; y += 4) a.fillRect(0, y, SIZE, 1);
  return set;
}

const CUSTOM_PAINTERS: Partial<Record<SurfaceKind, (random: () => number) => PaintedSet | null>> = {
  wall: paintWallpaper,
  wallDark: paintWallpaperDark,
  ceiling: paintDropCeiling,
  painting: paintPainting,
  screen: paintScreen,
};

/** One texture set per surface, cached for the lifetime of the world. */
export function createSurfaceTextures(kind: SurfaceKind): SurfaceTextures | null {
  if (typeof document === 'undefined') return null;
  const photo = PHOTO_SURFACES[kind];
  if (photo !== undefined) return photoTextures(photo.id, photo.tint);
  const paint = PAINTS[kind];
  const random = mulberry32(
    [...kind].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7),
  );

  const custom = CUSTOM_PAINTERS[kind]?.(random) ?? null;
  const height = custom?.height ?? paintHeight(paint, random);
  const { albedo, rough } = custom ?? paintAlbedo(kind, paint, random);

  const map = new THREE.CanvasTexture(albedo);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;

  const normalMap = normalFromHeight(height);
  if (normalMap === null) {
    map.dispose();
    roughnessMap.dispose();
    return null;
  }

  return { map, roughnessMap, normalMap, tint: 0xffffff };
}

/** Floor plane UVs need their own repeat scale; surface tiles are 2.2 m. */
export function scaleFloorTexture(texture: THREE.Texture, width: number, depth: number): void {
  texture.repeat.set(width / SURFACE_TILE, depth / SURFACE_TILE);
}
