import type { Vec2 } from '../core/geometry';
import { PITCH_LIMIT } from './config';

export interface MoveInput {
  readonly forward: number;
  readonly right: number;
}

export interface Look {
  readonly yaw: number;
  readonly pitch: number;
}

/** Diagonal input must not exceed cardinal speed. */
export function moveVector(forward: number, right: number): MoveInput {
  const length = Math.hypot(forward, right);
  if (length <= 1) return { forward, right };
  return { forward: forward / length, right: right / length };
}

export function clampPitch(pitch: number): number {
  return Math.min(Math.max(pitch, -PITCH_LIMIT), PITCH_LIMIT);
}

export function applyLookDelta(look: Look, deltaX: number, deltaY: number, sensitivity: number): Look {
  const yaw = Math.atan2(
    Math.sin(look.yaw - deltaX * sensitivity),
    Math.cos(look.yaw - deltaX * sensitivity),
  );
  const pitch = clampPitch(look.pitch - deltaY * sensitivity);
  return { yaw, pitch };
}

/**
 * Camera looks down -Z at yaw 0. Forward is (-sin yaw, -cos yaw) and right is
 * (cos yaw, -sin yaw), both on the walk plane.
 */
export function stepPosition(
  position: Vec2,
  yaw: number,
  input: MoveInput,
  speed: number,
  deltaSeconds: number,
): Vec2 {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const distance = speed * deltaSeconds;
  return {
    x: position.x + (input.right * cos - input.forward * sin) * distance,
    z: position.z + (input.right * -sin - input.forward * cos) * distance,
  };
}
