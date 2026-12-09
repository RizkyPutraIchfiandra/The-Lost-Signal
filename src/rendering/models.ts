import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { ModelId, PropPlacement } from '../content/chapter1/props';

export interface PropLayer {
  readonly group: THREE.Group;
  /** Resolves once every model is in the scene (failed models are skipped). */
  readonly ready: Promise<void>;
  dispose(): void;
}

/**
 * Loads each model once and places clones. Each clone is offset by its
 * measured bounds, so a placement's x/z is the footprint centre and y is the
 * surface it rests on, whatever pivot the source file uses.
 */
export function createPropLayer(placements: readonly PropPlacement[]): PropLayer {
  const group = new THREE.Group();
  group.name = 'props';
  const loader = new GLTFLoader();
  const sources = new Map<ModelId, Promise<THREE.Object3D | null>>();
  const owned = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
  let disposed = false;

  function source(id: ModelId): Promise<THREE.Object3D | null> {
    let pending = sources.get(id);
    if (pending === undefined) {
      const url = `${import.meta.env.BASE_URL}models/${id}/${id}.gltf`;
      pending = loader.loadAsync(url).then(
        (gltf) => {
          gltf.scene.traverse((child) => {
            if (!(child instanceof THREE.Mesh)) return;
            child.castShadow = true;
            child.receiveShadow = true;
            owned.add(child.geometry);
            const materials = Array.isArray(child.material) ? child.material : [child.material];
            for (const material of materials) {
              owned.add(material);
              if (material instanceof THREE.MeshStandardMaterial) {
                for (const texture of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap, material.aoMap]) {
                  if (texture !== null) {
                    texture.anisotropy = 4;
                    owned.add(texture);
                  }
                }
              }
            }
          });
          return gltf.scene;
        },
        (error: unknown) => {
          console.warn(`[props] could not load ${id}`, error);
          return null;
        },
      );
      sources.set(id, pending);
    }
    return pending;
  }

  const bounds = new THREE.Box3();
  const centre = new THREE.Vector3();

  const ready = Promise.all(
    placements.map(async (placement) => {
      const scene = await source(placement.model);
      if (scene === null || disposed) return;
      // Geometry and materials are shared between clones on purpose.
      const instance = scene.clone(true);
      instance.rotation.y = placement.rotY ?? 0;
      instance.updateMatrixWorld(true);
      bounds.setFromObject(instance);
      bounds.getCenter(centre);
      instance.position.set(
        placement.x - centre.x,
        (placement.y ?? 0) - bounds.min.y,
        placement.z - centre.z,
      );
      instance.userData['prop'] = placement.model;
      group.add(instance);
    }),
  ).then(() => {
    group.updateMatrixWorld(true);
  });

  return {
    group,
    ready,
    dispose(): void {
      disposed = true;
      group.removeFromParent();
      group.clear();
      for (const resource of owned) resource.dispose();
      owned.clear();
    },
  };
}
