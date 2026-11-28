import type { Aabb, Vec2 } from '../core/geometry';

/** Circle versus box, on the walk plane only. */
export function overlapsCircle(x: number, z: number, radius: number, box: Aabb): boolean {
  const nearestX = Math.min(Math.max(x, box.minX), box.maxX);
  const nearestZ = Math.min(Math.max(z, box.minZ), box.maxZ);
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

export function isBlocked(x: number, z: number, radius: number, colliders: readonly Aabb[]): boolean {
  return colliders.some((box) => overlapsCircle(x, z, radius, box));
}

/**
 * Axis-separated resolution gives wall sliding without a physics engine.
 * If the player somehow starts inside geometry, movement is allowed so a
 * bad spawn or reset can never trap them (no soft lock).
 */
export function resolveMovement(
  from: Vec2,
  to: Vec2,
  radius: number,
  colliders: readonly Aabb[],
): Vec2 {
  if (isBlocked(from.x, from.z, radius, colliders)) return to;

  let x = from.x;
  let z = from.z;
  if (!isBlocked(to.x, z, radius, colliders)) x = to.x;
  if (!isBlocked(x, to.z, radius, colliders)) z = to.z;
  return { x, z };
}
