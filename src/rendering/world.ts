import * as THREE from 'three';
import type { Aabb } from '../core/geometry';

interface BoxSpec {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly color: number;
  readonly emissive?: number;
}

const ROOM_HALF = 6;
const WALL_HEIGHT = 3;
const WALL_THICKNESS = 0.4;

const BOXES: readonly BoxSpec[] = [
  { x: 0, z: -ROOM_HALF, width: ROOM_HALF * 2 + WALL_THICKNESS, depth: WALL_THICKNESS, height: WALL_HEIGHT, color: 0x1e2731 },
  { x: 0, z: ROOM_HALF, width: ROOM_HALF * 2 + WALL_THICKNESS, depth: WALL_THICKNESS, height: WALL_HEIGHT, color: 0x1e2731 },
  { x: -ROOM_HALF, z: 0, width: WALL_THICKNESS, depth: ROOM_HALF * 2 + WALL_THICKNESS, height: WALL_HEIGHT, color: 0x1c242e },
  { x: ROOM_HALF, z: 0, width: WALL_THICKNESS, depth: ROOM_HALF * 2 + WALL_THICKNESS, height: WALL_HEIGHT, color: 0x1c242e },
  { x: -2.6, z: -1.8, width: 1.3, depth: 0.8, height: 0.95, color: 0x44586a },
  { x: 2.2, z: 1.6, width: 1.7, depth: 0.9, height: 1.1, color: 0x3a4a58 },
  { x: 0.6, z: -3.6, width: 0.7, depth: 0.7, height: 1.7, color: 0x4a5f70 },
  { x: 0, z: -ROOM_HALF + 0.3, width: 2.6, depth: 0.12, height: 0.9, color: 0x0d1a1c, emissive: 0x2f7d6a },
];

export interface World {
  readonly scene: THREE.Scene;
  readonly colliders: readonly Aabb[];
  readonly spawn: { readonly x: number; readonly z: number };
  dispose(): void;
}

function toAabb(spec: BoxSpec): Aabb {
  return {
    minX: spec.x - spec.width / 2,
    maxX: spec.x + spec.width / 2,
    minZ: spec.z - spec.depth / 2,
    maxZ: spec.z + spec.depth / 2,
  };
}

/**
 * Prototype room. Geometry and colliders come from the same specs, so the
 * visible walls and the blocking walls cannot drift apart.
 */
export function createWorld(): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.Fog(0x05070a, 9, 30);

  const floorGeometry = new THREE.PlaneGeometry(ROOM_HALF * 2, ROOM_HALF * 2);
  const floorMaterial = new THREE.MeshStandardMaterial({ color: 0x1b232c, roughness: 0.9 });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const meshes: THREE.Mesh[] = [floor];

  for (const spec of BOXES) {
    const geometry = new THREE.BoxGeometry(spec.width, spec.height, spec.depth);
    const material = new THREE.MeshStandardMaterial({
      color: spec.color,
      roughness: 0.65,
      metalness: 0.15,
      ...(spec.emissive === undefined ? {} : { emissive: spec.emissive, emissiveIntensity: 1.4 }),
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(spec.x, spec.height / 2, spec.z);
    scene.add(mesh);
    meshes.push(mesh);
  }

  scene.add(new THREE.HemisphereLight(0x9fc3d8, 0x0a0d12, 1.6));
  const keyLight = new THREE.DirectionalLight(0xc9dced, 2.2);
  keyLight.position.set(4, 7, 3);
  scene.add(keyLight);

  return {
    scene,
    colliders: BOXES.map(toAabb),
    spawn: { x: 0, z: 4.5 },
    dispose(): void {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const material of materials) material.dispose();
      }
    },
  };
}
