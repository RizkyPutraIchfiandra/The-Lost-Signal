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
