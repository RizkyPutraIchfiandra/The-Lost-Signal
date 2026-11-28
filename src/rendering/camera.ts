import * as THREE from 'three';
import type { Vec2 } from '../core/geometry';

export function createCamera(): THREE.PerspectiveCamera {
  return new THREE.PerspectiveCamera(65, 1, 0.1, 80);
}

export function applyCamera(
  camera: THREE.PerspectiveCamera,
  position: Vec2,
  yaw: number,
  pitch: number,
  eyeHeight: number,
): void {
  camera.position.set(position.x, eyeHeight, position.z);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}
