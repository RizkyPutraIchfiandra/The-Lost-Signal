import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Aabb } from '../core/geometry';
import type { RayPick } from '../interaction/targeting';
import { PROPS, propColliders } from '../content/chapter1/props';
import { createPropLayer } from './models';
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
import {
  SURFACE_TILE,
  createSurfaceTextures,
  type SurfaceKind,
  type SurfaceTextures,
} from './textures';

export interface World {
  readonly scene: THREE.Scene;
  readonly colliders: readonly Aabb[];
  readonly spawn: { readonly x: number; readonly z: number; readonly yaw: number };
  /** Resolves when the real-world prop models are placed. */
  readonly ready: Promise<void>;
  /** Nearest-first hits along the camera's centre ray, as plain data. */
  raycast(camera: THREE.Camera): readonly RayPick[];
  /** Facility power. Powered fixtures are dim until the fuse puzzle is done. */
  setPowered(powered: boolean): void;
  /** Brightens one clue marker; null restores every marker to rest. */
  setHighlight(id: string | null): void;
  /** Brief activation flash on one clue marker. */
  flash(id: string): void;
  /** Ambient animation: marker pulse and dying-light flicker. */
  update(elapsed: number): void;
  dispose(): void;
}

export interface WorldOptions {
  /** Only the browser runtime passes a renderer; tests build the scene bare. */
  readonly renderer?: THREE.WebGLRenderer;
}

function interactableIdOf(object: THREE.Object3D): string | null {
  const id: unknown = object.userData['interactableId'];
  return typeof id === 'string' ? id : null;
}

/**
 * Box UVs are per-face 0..1, which stretches one tile across a whole wall.
 * Project the local position instead so every surface keeps a 2.2 m grain.
 */
function projectUv(geometry: THREE.BufferGeometry): void {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv');
  for (let index = 0; index < position.count; index += 1) {
    const nx = Math.abs(normal.getX(index));
    const ny = Math.abs(normal.getY(index));
    const nz = Math.abs(normal.getZ(index));
    const px = position.getX(index);
    const py = position.getY(index);
    const pz = position.getZ(index);
    if (nx >= ny && nx >= nz) uv.setXY(index, pz / SURFACE_TILE, py / SURFACE_TILE);
    else if (ny >= nz) uv.setXY(index, px / SURFACE_TILE, pz / SURFACE_TILE);
    else uv.setXY(index, px / SURFACE_TILE, py / SURFACE_TILE);
  }
  uv.needsUpdate = true;
}

function cylinderUv(geometry: THREE.BufferGeometry, spec: BoxSpec): void {
  const uv = geometry.getAttribute('uv');
  const circumference = Math.PI * spec.width;
  for (let index = 0; index < uv.count; index += 1) {
    uv.setXY(index, (uv.getX(index) * circumference) / SURFACE_TILE, (uv.getY(index) * spec.height) / SURFACE_TILE);
  }
  uv.needsUpdate = true;
}

function buildGeometry(spec: BoxSpec): THREE.BufferGeometry {
  const geometry =
    spec.shape === 'cylinder'
      ? new THREE.CylinderGeometry(spec.width / 2, spec.width / 2, spec.height, spec.segments ?? 12)
      : new THREE.BoxGeometry(spec.width, spec.height, spec.depth);

  if (spec.shape === 'cylinder') cylinderUv(geometry, spec);
  // Pictures and screens show one whole image per face, not a 2.2 m tile.
  else if (spec.surface !== 'painting' && spec.surface !== 'screen') projectUv(geometry);

  geometry.rotateX(spec.rotationX ?? 0);
  geometry.rotateZ(spec.rotationZ ?? 0);
  geometry.rotateY(spec.rotationY ?? 0);
  geometry.translate(spec.x, spec.y ?? spec.height / 2, spec.z);
  return geometry;
}

/**
 * Chapter 1 environment. Geometry, lights, markers and colliders all come from
 * `content/chapter1/rooms.ts`, so the visible route cannot drift from the
 * walkable route.
 */
export function createWorld(options: WorldOptions = {}): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  // Exponential haze reads as dusty air instead of a hard far wall.
  scene.fog = new THREE.FogExp2(0x0a1016, 0.042);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const meshes: THREE.Mesh[] = [];
  const surfaces = new Map<SurfaceKind, SurfaceTextures | null>();
  const boxGroups = new Map<
    string,
    { geometries: THREE.BufferGeometry[]; material: THREE.MeshStandardMaterial }
  >();

  function surfaceTextures(requested: SurfaceKind): SurfaceTextures | null {
    // Every wall shares one wallpaper texture so no section looks different.
    const kind: SurfaceKind = requested === 'wallDark' ? 'wall' : requested;
    if (surfaces.has(kind)) return surfaces.get(kind) ?? null;
    const created = createSurfaceTextures(kind);
    surfaces.set(kind, created);
    return created;
  }

  function createBoxMaterial(spec: BoxSpec): THREE.MeshStandardMaterial {
    const textures = spec.surface === undefined ? null : surfaceTextures(spec.surface);
    const material = new THREE.MeshStandardMaterial({
      color: textures === null ? spec.color : textures.tint,
      roughness: spec.roughness ?? 0.7,
      metalness: spec.metalness ?? 0.12,
      ...(textures === null
        ? {}
        : {
            map: textures.map,
            roughnessMap: textures.roughnessMap,
            normalMap: textures.normalMap,
            normalScale: new THREE.Vector2(0.7, 0.7),
          }),
      ...(spec.emissive === undefined
        ? {}
        : {
            emissive: spec.emissive,
            emissiveIntensity: spec.emissiveIntensity ?? 0.55,
            // A lit screen glows with its picture, not one flat colour.
            ...(textures === null ? {} : { emissiveMap: textures.map }),
          }),
    });
    return material;
  }

  const floorGeometry = new THREE.PlaneGeometry(FLOOR.width, FLOOR.depth);
  const floorTextures = surfaceTextures('floor');
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: floorTextures === null ? FLOOR_COLOR : floorTextures.tint,
    map: floorTextures?.map ?? null,
    roughnessMap: floorTextures?.roughnessMap ?? null,
    normalMap: floorTextures?.normalMap ?? null,
    roughness: 0.86,
    metalness: 0.05,
  });
  if (floorTextures !== null) {
    floorTextures.map.repeat.set(FLOOR.width / SURFACE_TILE, FLOOR.depth / SURFACE_TILE);
    floorTextures.roughnessMap?.repeat.copy(floorTextures.map.repeat);
    floorTextures.normalMap?.repeat.copy(floorTextures.map.repeat);
  }
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.position.set(FLOOR.x, 0, FLOOR.z);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  geometries.push(floorGeometry);
  materials.push(floorMaterial);
  meshes.push(floor);

  for (const spec of ROOM_BOXES) {
    const key = [
      spec.color,
      spec.surface ?? 'flat',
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
    group.geometries.push(buildGeometry(spec));
  }

  // One mesh per material instead of one per prop keeps the draw-call budget
  // flat as set dressing grows.
  for (const group of boxGroups.values()) {
    const merged = mergeGeometries(group.geometries);
    for (const geometry of group.geometries) geometry.dispose();
    if (merged === null) continue;
    const mesh = new THREE.Mesh(merged, group.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    geometries.push(merged);
    materials.push(group.material);
    meshes.push(mesh);
  }

  // One warm marker material per clue: the same visual language, but the
  // targeted one can brighten on its own.
  interface Marker {
    readonly material: THREE.MeshStandardMaterial;
    readonly base: number;
    flashUntil: number;
    phase: number;
    highlighted: boolean;
  }
  const markers = new Map<string, Marker>();

  // Aiming uses an invisible proxy the size of the prop, so the glow can stay
  // a small "inspect here" bead instead of a slab covering the whole object.
  const markerGeometry = new THREE.SphereGeometry(0.032, 12, 8);
  geometries.push(markerGeometry);

  for (const spec of INTERACTABLES) {
    const proxyGeometry = new THREE.BoxGeometry(spec.width, spec.height, spec.depth);
    const proxy = new THREE.Mesh(proxyGeometry, new THREE.MeshBasicMaterial());
    proxy.position.set(spec.x, spec.y, spec.z);
    proxy.visible = false;
    proxy.userData['interactableId'] = spec.id;
    scene.add(proxy);
    geometries.push(proxyGeometry);
    materials.push(proxy.material);
    meshes.push(proxy);

    const material = new THREE.MeshStandardMaterial({
      color: 0x241a0c,
      emissive: ACCENT_COLOR,
      emissiveIntensity: 1.1,
      roughness: 0.4,
    });
    const marker = new THREE.Mesh(markerGeometry, material);
    marker.position.set(spec.x, spec.y + spec.height / 2 - 0.02, spec.z);
    marker.userData['interactableId'] = spec.id;
    scene.add(marker);
    materials.push(material);
    meshes.push(marker);
    markers.set(spec.id, {
      material,
      base: 1.1,
      flashUntil: 0,
      phase: markers.size * 1.7,
      highlighted: false,
    });
  }

  scene.add(new THREE.HemisphereLight(0x9fc3d8, 0x070a0e, 0.9));
  // A little flat fill keeps distant wall planes readable instead of black.
  scene.add(new THREE.AmbientLight(0x1d2a38, 0.4));

  const poweredLights: { light: THREE.Light; full: number }[] = [];
  const flickerLights: { light: THREE.PointLight; full: number; seed: number }[] = [];

  for (const spec of ROOM_LIGHTS) {
    let light: THREE.Light;
    if (spec.spot !== undefined) {
      const spot = new THREE.SpotLight(
        spec.color,
        spec.intensity,
        spec.distance,
        spec.spot.angle,
        spec.spot.penumbra,
        1.6,
      );
      spot.position.set(spec.x, spec.y, spec.z);
      spot.target.position.set(spec.x, 0, spec.z);
      scene.add(spot.target);
      if (spec.shadow === true) {
        spot.castShadow = true;
        spot.shadow.mapSize.set(1024, 1024);
        spot.shadow.bias = -0.0012;
        spot.shadow.camera.far = spec.distance;
      }
      light = spot;
    } else {
      const point = new THREE.PointLight(spec.color, spec.intensity, spec.distance, 2);
      point.position.set(spec.x, spec.y, spec.z);
      if (spec.shadow === true) {
        point.castShadow = true;
        point.shadow.mapSize.set(512, 512);
        point.shadow.bias = -0.004;
      }
      light = point;
    }
    scene.add(light);
    if (spec.powered === true) poweredLights.push({ light, full: spec.intensity });
    if (spec.flicker === true && light instanceof THREE.PointLight) {
      flickerLights.push({ light, full: spec.intensity, seed: flickerLights.length * 13.7 });
    }
  }

  // Floating dust: catches the lights and gives the air volume. Positions are
  // updated in place each frame, so there is no per-frame allocation.
  const DUST_COUNT = 300;
  const dustBase = new Float32Array(DUST_COUNT * 3);
  const dustPositions = new Float32Array(DUST_COUNT * 3);
  const dustRandom = (() => {
    let seed = 1337;
    return (): number => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  })();
  for (let index = 0; index < DUST_COUNT; index += 1) {
    dustBase[index * 3] = FLOOR.x + (dustRandom() - 0.5) * FLOOR.width;
    dustBase[index * 3 + 1] = 0.2 + dustRandom() * 3.4;
    dustBase[index * 3 + 2] = FLOOR.z + (dustRandom() - 0.5) * FLOOR.depth;
  }
  dustPositions.set(dustBase);
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  let dustSprite: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const spriteCanvas = document.createElement('canvas');
    spriteCanvas.width = 32;
    spriteCanvas.height = 32;
    const sctx = spriteCanvas.getContext('2d');
    if (sctx !== null) {
      const gradient = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.4, 'rgba(255,255,255,0.35)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      sctx.fillStyle = gradient;
      sctx.fillRect(0, 0, 32, 32);
      dustSprite = new THREE.CanvasTexture(spriteCanvas);
    }
  }
  const dustMaterial = new THREE.PointsMaterial({
    color: 0xb9c4cc,
    size: 0.035,
    map: dustSprite,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false;
  // Never a raycast target: interaction must ignore the air.
  dust.raycast = (): void => undefined;
  scene.add(dust);
  geometries.push(dustGeometry);
  materials.push(dustMaterial);

  let envTexture: THREE.Texture | null = null;
  if (options.renderer !== undefined) {
    const pmrem = new THREE.PMREMGenerator(options.renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.06);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.22;
    pmrem.dispose();
    envTexture = environment.texture;
    // Nothing in the level moves, so one shadow pass is enough; re-rendering
    // three 1024px maps every frame halved the frame rate on integrated GPUs.
    options.renderer.shadowMap.autoUpdate = false;
    options.renderer.shadowMap.needsUpdate = true;
  }

  // Static scene; world matrices are needed even before the first render
  // (tests, and the first targeting pass).
  scene.updateMatrixWorld(true);

  // Interaction rays see walls, fixtures and clue proxies, not loose props:
  // a recorder model sitting on its clue must not hide the prompt.
  const raycastTargets = [...scene.children];

  const props = createPropLayer(options.renderer === undefined ? [] : PROPS);
  scene.add(props.group);
  const ready = props.ready.then(() => {
    // Props never move: skip recomputing hundreds of matrices every frame.
    props.group.traverse((child) => {
      child.matrixAutoUpdate = false;
    });
    // Static shadows were baked before the models existed.
    if (options.renderer !== undefined) options.renderer.shadowMap.needsUpdate = true;
  });

  const raycaster = new THREE.Raycaster();
  const screenCentre = new THREE.Vector2(0, 0);
  let highlight: string | null = null;
  let elapsedTime = 0;

  function setPowered(powered: boolean): void {
    for (const { light, full } of poweredLights) {
      // Emergency residual: dark enough to read as a dead grid, bright enough
      // to walk and find the fuse panel without a torch.
      light.intensity = powered ? full : full * 0.18;
    }
  }
  setPowered(false);

  return {
    scene,
    colliders: [...collidersFor(ROOM_BOXES), ...propColliders()],
    ready,
    spawn: { x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw },
    setPowered,
    setHighlight(id: string | null): void {
      if (id === highlight) return;
      highlight = id;
      for (const [key, marker] of markers) {
        marker.highlighted = key === id;
        marker.material.emissiveIntensity = marker.highlighted ? marker.base * 2.4 : marker.base;
      }
    },
    flash(id: string): void {
      const marker = markers.get(id);
      if (marker !== undefined) marker.flashUntil = elapsedTime + 0.45;
    },
    update(elapsed: number): void {
      elapsedTime = elapsed;
      for (const marker of markers.values()) {
        const flash = marker.flashUntil > elapsed ? 2.6 : 0;
        const pulse = 0.22 * Math.sin(elapsed * 2.1 + marker.phase);
        const active = marker.highlighted ? marker.base * 2.4 : marker.base;
        marker.material.emissiveIntensity = active + pulse + flash;
      }
      for (let index = 0; index < DUST_COUNT; index += 1) {
        const i3 = index * 3;
        const phase = index * 0.37;
        dustPositions[i3] = (dustBase[i3] ?? 0) + Math.sin(elapsed * 0.11 + phase) * 0.35;
        dustPositions[i3 + 1] = (dustBase[i3 + 1] ?? 0) + Math.sin(elapsed * 0.07 + phase * 1.3) * 0.25;
        dustPositions[i3 + 2] = (dustBase[i3 + 2] ?? 0) + Math.cos(elapsed * 0.09 + phase * 0.7) * 0.35;
      }
      dustGeometry.attributes['position']!.needsUpdate = true;
      for (const { light, full, seed } of flickerLights) {
        const noise = Math.sin(elapsed * 11 + seed) * Math.sin(elapsed * 3.3 + seed * 2);
        light.intensity = full * (noise > -0.55 ? 1 : 0.35);
      }
    },
    raycast(camera): readonly RayPick[] {
      // The renderer updates this only after our targeting pass, so without
      // this the ray would trail the camera by one frame.
      camera.updateMatrixWorld();
      raycaster.setFromCamera(screenCentre, camera);
      return raycaster.intersectObjects(raycastTargets, true).map((hit) => ({
        interactableId: interactableIdOf(hit.object),
        distance: hit.distance,
      }));
    },
    dispose(): void {
      props.dispose();
      for (const mesh of meshes) scene.remove(mesh);
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const textures of surfaces.values()) {
        textures?.map.dispose();
        textures?.roughnessMap.dispose();
        textures?.normalMap.dispose();
      }
      envTexture?.dispose();
      dustSprite?.dispose();
      scene.remove(dust);
      scene.environment = null;
    },
  };
}
