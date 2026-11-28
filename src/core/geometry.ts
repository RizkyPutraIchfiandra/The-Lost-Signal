export interface Vec2 {
  readonly x: number;
  readonly z: number;
}

/** Axis-aligned footprint on the walk plane; prototype geometry is full height. */
export interface Aabb {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export function aabbFromCenter(x: number, z: number, width: number, depth: number): Aabb {
  return {
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
  };
}
