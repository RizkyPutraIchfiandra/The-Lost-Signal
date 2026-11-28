import * as THREE from 'three';
import type { Aabb } from '../core/geometry';
import type { RayPick } from '../interaction/targeting';
import {
  ACCENT_COLOR,
  FLOOR,
  FLOOR_COLOR,
  INTERACTABLES,
  ROOM_BOXES,
  ROOM_LIGHTS,
  SPAWN,
  collidersFor,
} from '../content/chapter1/rooms';

export interface World {
  readonly scene: THREE.Scene;
  readonly colliders: readonly Aabb[];
  readonly spawn: { readonly x: number; readonly z: number; readonly yaw: number };
  /** Nearest-first hits along the camera's centre ray, as plain data. */
  raycast(camera: THREE.Camera): readonly RayPick[];
  /** Facility power. Powered fixtures are dim until the fuse puzzle is done. */
  setPowered(powered: boolean): void;
  dispose(): void;
}

function interactableIdOf(object: THREE.Object3D): string | null {
  const id: unknown = object.userData['interactableId'];
  return typeof id === 'string' ? id : null;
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
    marker.userData['interactableId'] = spec.id;
    scene.add(marker);
    geometries.push(geometry);
    meshes.push(marker);
  }

  scene.add(new THREE.HemisphereLight(0x9fc3d8, 0x070a0e, 0.8));
  const poweredLights: { light: THREE.PointLight; full: number }[] = [];
  for (const spec of ROOM_LIGHTS) {
    const light = new THREE.PointLight(spec.color, spec.intensity, spec.distance, 2);
    light.position.set(spec.x, spec.y, spec.z);
    scene.add(light);
    if (spec.powered === true) poweredLights.push({ light, full: spec.intensity });
  }

  // Static scene; world matrices are needed even before the first render
  // (tests, and the first targeting pass).
  scene.updateMatrixWorld(true);

  const raycaster = new THREE.Raycaster();
  const screenCentre = new THREE.Vector2(0, 0);

  function setPowered(powered: boolean): void {
    for (const { light, full } of poweredLights) {
      // A residual glow keeps the corridor walkable before the repair.
      light.intensity = powered ? full : full * 0.05;
    }
  }
  setPowered(false);

  return {
    scene,
    colliders: collidersFor(ROOM_BOXES),
    spawn: { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw },
    setPowered,
    raycast(camera): readonly RayPick[] {
      // The renderer updates this only after our targeting pass, so without
      // this the ray would trail the camera by one frame.
      camera.updateMatrixWorld();
      raycaster.setFromCamera(screenCentre, camera);
      return raycaster.intersectObjects(scene.children, true).map((hit) => ({
        interactableId: interactableIdOf(hit.object),
        distance: hit.distance,
      }));
    },
    dispose(): void {
      for (const mesh of meshes) scene.remove(mesh);
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
