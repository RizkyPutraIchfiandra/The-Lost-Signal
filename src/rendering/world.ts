import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
  type BoxSpec,
} from '../content/chapter1/rooms';
import { createFloorTexture } from './textures';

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

function createBoxMaterial(spec: BoxSpec): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: spec.roughness ?? 0.7,
    metalness: spec.metalness ?? 0.12,
    ...(spec.emissive === undefined
      ? {}
      : {
          emissive: spec.emissive,
          emissiveIntensity: spec.emissiveIntensity ?? 0.55,
        }),
  });
}

/**
 * Chapter 1 environment. Geometry, lights, markers and colliders all come from
 * `content/chapter1/rooms.ts`, so the visible route cannot drift from the
 * walkable route.
 */
export function createWorld(): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.Fog(0x070b10, 12, 34);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const meshes: THREE.Mesh[] = [];
  const boxGroups = new Map<
    string,
    { geometries: THREE.BufferGeometry[]; material: THREE.MeshStandardMaterial }
  >();

  const floorGeometry = new THREE.PlaneGeometry(FLOOR.width, FLOOR.depth);
  const floorTexture = createFloorTexture();
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: floorTexture === null ? FLOOR_COLOR : 0xffffff,
    map: floorTexture,
    roughness: 0.88,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.position.set(FLOOR.x, 0, FLOOR.z);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  geometries.push(floorGeometry);
  materials.push(floorMaterial);
  meshes.push(floor);

  for (const spec of ROOM_BOXES) {
    const key = [
      spec.color,
      spec.roughness ?? 0.7,
      spec.metalness ?? 0.12,
      spec.emissive ?? 0,
      spec.emissive === undefined ? 0 : (spec.emissiveIntensity ?? 0.55),
    ].join(':');
    let group = boxGroups.get(key);
    if (group === undefined) {
      group = { geometries: [], material: createBoxMaterial(spec) };
      boxGroups.set(key, group);
    }
    const geometry = new THREE.BoxGeometry(spec.width, spec.height, spec.depth);
    geometry.rotateY(spec.rotationY ?? 0);
    geometry.translate(spec.x, spec.y ?? spec.height / 2, spec.z);
    group.geometries.push(geometry);
  }

  // One mesh per material instead of one per prop keeps the draw-call budget
  // flat as set dressing grows.
  for (const group of boxGroups.values()) {
    const merged = mergeGeometries(group.geometries);
    for (const geometry of group.geometries) geometry.dispose();
    if (merged === null) continue;
    const mesh = new THREE.Mesh(merged, group.material);
    scene.add(mesh);
    geometries.push(merged);
    materials.push(group.material);
    meshes.push(mesh);
  }

  // One warm marker material for every clue: a single visual language.
  const markerMaterial = new THREE.MeshStandardMaterial({
    color: 0x241a0c,
    emissive: ACCENT_COLOR,
    emissiveIntensity: 1.4,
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

  scene.add(new THREE.HemisphereLight(0x9fc3d8, 0x070a0e, 1.35));
  // A little flat fill keeps distant wall planes readable instead of black.
  scene.add(new THREE.AmbientLight(0x1d2a38, 0.55));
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
      floorTexture?.dispose();
    },
  };
}

