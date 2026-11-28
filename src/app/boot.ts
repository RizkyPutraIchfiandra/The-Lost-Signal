import * as THREE from 'three';
import { detectWebGL2 } from './capabilities';
import { hideOverlay, showOverlay } from '../ui/status';

const MAX_PIXEL_RATIO = 1.5;
const MAX_DELTA_SECONDS = 0.1;

export interface GameHandle {
  dispose(): void;
}

const INERT: GameHandle = { dispose: (): void => {} };

/**
 * M0 boot: capability gate, one renderer, one scene, resize, clamped loop.
 * Renderer lifecycle moves to src/rendering in M1; keep this file thin until then.
 */
export function boot(root: HTMLElement): GameHandle {
  showOverlay('THE LOST SIGNAL', 'Restoring equipment…');

  if (detectWebGL2() === 'unsupported') {
    showOverlay(
      'Cannot start',
      'This browser does not provide WebGL2, which THE LOST SIGNAL requires.',
      'Use a current Chrome or Edge with hardware acceleration enabled, then reload.',
      'error',
    );
    return INERT;
  }

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    showOverlay(
      'Renderer failed',
      'The 3D renderer could not be created.',
      error instanceof Error ? error.message : 'Unknown error.',
      'error',
    );
    return INERT;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  root.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070a);
  scene.fog = new THREE.Fog(0x05070a, 6, 22);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 60);
  camera.position.set(0, 1.65, 4.2);
  camera.lookAt(0, 1.1, 0);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x1b232c, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const equipment = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x44586a, roughness: 0.55, metalness: 0.25 }),
  );
  equipment.position.set(0, 0.6, 0);
  scene.add(equipment);

  scene.add(new THREE.HemisphereLight(0x9fc3d8, 0x0a0d12, 1.6));
  const keyLight = new THREE.DirectionalLight(0xc9dced, 2.4);
  keyLight.position.set(3, 6, 2);
  scene.add(keyLight);

  const resize = (): void => {
    const width = root.clientWidth || window.innerWidth;
    const height = root.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1);
    camera.updateProjectionMatrix();
  };

  const onContextLost = (event: Event): void => {
    event.preventDefault();
    cancelAnimationFrame(frame);
    showOverlay(
      'Signal lost',
      'The 3D context was lost and cannot continue.',
      'Reload the page to resume.',
      'error',
    );
  };

  let frame = 0;
  let last = performance.now();
  let firstFrame = true;
  // Decorative motion only; the scene is static for users who ask for less motion.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderFrame = (now: number): void => {
    frame = requestAnimationFrame(renderFrame);
    const delta = Math.min((now - last) / 1000, MAX_DELTA_SECONDS);
    last = now;
    if (!reduceMotion) equipment.rotation.y += delta * 0.35;
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      hideOverlay();
    }
  };

  resize();
  // ResizeObserver fires after layout settles; window resize alone can read stale sizes.
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(root);
  window.addEventListener('resize', resize);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  frame = requestAnimationFrame(renderFrame);

  return {
    dispose(): void {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) material.dispose();
      });
      renderer.dispose();
      // Release the GL context explicitly; HMR reloads would otherwise stack contexts.
      renderer.forceContextLoss();
      renderer.domElement.remove();
      hideOverlay();
    },
  };
}
