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
  | 'poster';

export interface SurfaceTextures {
  readonly map: THREE.CanvasTexture;
  readonly roughnessMap: THREE.CanvasTexture;
  readonly normalMap: THREE.CanvasTexture;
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

const SIZE = 256;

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

  for (let index = 0; index < 2600; index += 1) {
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
    const radius = 14 + random() * 52;
    splotch(ctx, random() * SIZE, random() * SIZE, radius, 'rgba(20, 16, 12, 0.16)');
    const tone = Math.round((paint.rough + 0.08) * 255);
    splotch(rctx, random() * SIZE, random() * SIZE, radius, `rgba(${tone},${tone},${tone},0.4)`);
  }
  for (let index = 0; index < paint.streaks; index += 1) {
    const x = random() * SIZE;
    const length = 8 + random() * 70;
    ctx.strokeStyle = `rgba(10, 12, 14, ${(0.04 + random() * 0.08).toFixed(3)})`;
    ctx.lineWidth = 0.6 + random() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, random() * SIZE);
    ctx.lineTo(x + (random() - 0.5) * 6, length);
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
      ctx.strokeStyle = `rgba(210, 226, 236, ${(0.02 + random() * 0.05).toFixed(3)})`;
      ctx.fillRect(0, y, SIZE, 0.6);
    }
  }

  if (paint.rust !== undefined && paint.rust > 0) {
    for (let index = 0; index < paint.rust; index += 1) {
      const x = random() * SIZE;
      const y = random() * SIZE;
      const radius = 4 + random() * 16;
      splotch(ctx, x, y, radius, 'rgba(120, 62, 28, 0.5)');
      splotch(ctx, x, y, radius * 0.6, 'rgba(86, 42, 18, 0.4)');
      const tone = 220;
      splotch(rctx, x, y, radius, `rgba(${tone},${tone},${tone},0.55)`);
    }
  }

  for (let index = 0; index < 900; index += 1) {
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

/** One texture set per surface, cached for the lifetime of the world. */
export function createSurfaceTextures(kind: SurfaceKind): SurfaceTextures | null {
  if (typeof document === 'undefined') return null;
  const paint = PAINTS[kind];
  const random = mulberry32(
    [...kind].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7),
  );

  const height = paintHeight(paint, random);
  const { albedo, rough } = paintAlbedo(kind, paint, random);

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

  return { map, roughnessMap, normalMap };
}

/** Floor plane UVs need their own repeat scale; surface tiles are 2.2 m. */
export function scaleFloorTexture(texture: THREE.Texture, width: number, depth: number): void {
  texture.repeat.set(width / SURFACE_TILE, depth / SURFACE_TILE);
}
