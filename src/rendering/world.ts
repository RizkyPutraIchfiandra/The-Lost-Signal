import * as THREE from 'three';
import { aabbFromCenter, type Aabb } from '../core/geometry';
import {
  ACCENT_COLOR,
  FLOOR,
  FLOOR_COLOR,
  INTERACTABLES,
  ROOM_BOXES,
  ROOM_LIGHTS,
  SPAWN,
  type BoxSpec,
} from '../content/chapter1/rooms';

export interface World {
  readonly scene: THREE.Scene;
  readonly colliders: readonly Aabb[];
  readonly spawn: { readonly x: number; readonly z: number; readonly yaw: number };
  dispose(): void;
}

/** Flat footprints only; non-solid pieces are decorative or overhead. */
export function collidersFor(boxes: readonly BoxSpec[]): Aabb[] {
  return boxes
    .filter((box) => box.solid !== false)
    .map((box) => aabbFromCenter(box.x, box.z, box.width, box.depth));
}

/**
 * Chapter 1 environment. Geometry, lights, markers and colliders all come from
 * `content/chapter1/rooms.ts`, so the visible route cannot drift from the
 * walkable route.
 */
export function createWorld(): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.Fog(0x05070a, 14, 36);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const meshes: THREE.Mesh[] = [];

  const floorGeometry = new THREE.PlaneGeometry(FLOOR.width, FLOOR.depth);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: FLOOR_COLOR, roughness: 0.95 });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.position.set(FLOOR.x, 0, FLOOR.z);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  geometries.push(floorGeometry);
  materials.push(floorMaterial);
  meshes.push(floor);

  for (const spec of ROOM_BOXES) {
    const geometry = new THREE.BoxGeometry(spec.width, spec.height, spec.depth);
    const material = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.7,
      metalness: 0.12,
      ...(spec.emissive === undefined
        ? {}
        : { emissive: spec.emissive, emissiveIntensity: 0.55 }),
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(spec.x, spec.y ?? spec.height / 2, spec.z);
    scene.add(mesh);
    geometries.push(geometry);
    materials.push(material);
    meshes.push(mesh);
  }

  // One warm marker material for every clue: a single visual language.
  const markerMaterial = new THREE.MeshStandardMaterial({
    color: 0x241a0c,
    emissive: ACCENT_COLOR,
    emissiveIntensity: 2,
    roughness: 0.45,
  });
  materials.push(markerMaterial);

  for (const spec of INTERACTABLES) {
    const geometry = new THREE.BoxGeometry(spec.width, spec.height, spec.depth);
    const marker = new THREE.Mesh(geometry, markerMaterial);
    marker.position.set(spec.x, spec.y, spec.z);
    scene.add(marker);
    geometries.push(geometry);
    meshes.push(marker);
  }

  scene.add(new THREE.HemisphereLight(0x9fc3d8, 0x070a0e, 0.8));
  for (const spec of ROOM_LIGHTS) {
    const light = new THREE.PointLight(spec.color, spec.intensity, spec.distance, 2);
    light.position.set(spec.x, spec.y, spec.z);
    scene.add(light);
  }

  return {
    scene,
    colliders: collidersFor(ROOM_BOXES),
    spawn: { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw },
    dispose(): void {
      for (const mesh of meshes) scene.remove(mesh);
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
