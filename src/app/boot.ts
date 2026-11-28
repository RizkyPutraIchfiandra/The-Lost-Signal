import * as THREE from 'three';
import { detectWebGL2 } from './capabilities';
import { createAmbience } from '../audio/ambience';
import { zoneAt } from '../content/chapter1/rooms';
import { createDebugOverlay, type DebugOverlay } from '../core/debug';
import { startLoop } from '../core/loop';
import type { Vec2 } from '../core/geometry';
import { createInput } from '../input/input';
import { reduceFocus, type FocusState } from '../input/focus';
import { applyLookDelta, stepPosition } from '../player/movement';
import { resolveMovement } from '../player/collision';
import {
  EYE_HEIGHT,
  LOOK_SENSITIVITY,
  MAX_PIXEL_RATIO,
  PLAYER_RADIUS,
  WALK_SPEED,
} from '../player/config';
import { applyCamera, createCamera } from '../rendering/camera';
import { createRenderer } from '../rendering/renderer';
import { createWorld } from '../rendering/world';
import { hidePanel, showPanel } from '../ui/panels';
import { hideOverlay, showOverlay } from '../ui/status';

export interface GameHandle {
  dispose(): void;
}

const INERT: GameHandle = { dispose: (): void => {} };

const CONTROLS: readonly string[] = [
  'WASD — move',
  'Mouse — look',
  'E — interact',
  'Tab — journal',
  'Esc — pause',
];

/**
 * M1/M2 runtime: one renderer, one world, one focus owner, one clock.
 * Interaction targets and puzzle content are not implemented yet.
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
    renderer = createRenderer({ maxPixelRatio: MAX_PIXEL_RATIO });
  } catch (error) {
    showOverlay(
      'Renderer failed',
      'The 3D renderer could not be created.',
      error instanceof Error ? error.message : 'Unknown error.',
      'error',
    );
    return INERT;
  }

  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  root.append(canvas);

  const world = createWorld();
  const camera = createCamera();
  const ambience = createAmbience();

  let focus: FocusState = { mode: 'paused' };
  let position: Vec2 = { x: world.spawn.x, z: world.spawn.z };
  let yaw = world.spawn.yaw;
  let pitch = 0;
  let lastAction = 'none';
  let firstFrame = true;

  const debug: DebugOverlay | null = new URLSearchParams(window.location.search).has('debug')
    ? createDebugOverlay(root)
    : null;

  function requestResume(): void {
    const next = reduceFocus(focus, 'resume');
    if (next.mode === focus.mode) return;
    focus = next;
    hidePanel();
    input.requestLock();
    ambience.setActive(true);
  }

  function openPause(note?: string): void {
    showPanel({
      title: 'PAUSED',
      body: CONTROLS,
      ...(note === undefined ? {} : { hint: note }),
      actions: [{ label: 'Resume', onSelect: requestResume }],
    });
  }

  function pause(): void {
    const next = reduceFocus(focus, 'pause');
    if (next.mode === focus.mode) return;
    focus = next;
    input.exitLock();
    ambience.setActive(false);
    openPause();
  }

  function toggleJournal(): void {
    const next = reduceFocus(focus, 'toggleJournal');
    if (next.mode === focus.mode) return;
    focus = next;

    if (focus.mode === 'journal') {
      input.exitLock();
      ambience.setActive(false);
      showPanel({
        title: 'JOURNAL',
        body: ['No evidence recorded yet.'],
        hint: 'Press Tab or Return to continue.',
        actions: [{ label: 'Return', onSelect: toggleJournal }],
      });
      return;
    }

    hidePanel();
    input.requestLock();
    ambience.setActive(true);
  }

  const input = createInput(canvas, {
    onPause: pause,
    onToggleJournal: toggleJournal,
    onInteract: () => {
      // Intents are only meaningful while the player controls the world.
      if (focus.mode !== 'playing') return;
      lastAction = 'interact';
    },
    onLockChange: (locked) => {
      if (locked) return;
      const next = reduceFocus(focus, 'lockLost');
      if (next.mode === focus.mode) return;
      focus = next;
      ambience.setActive(false);
      openPause('Mouse control was released. Click Resume to continue.');
    },
    onLockError: () => {
      // Chrome throttles re-lock right after Esc; stay paused instead of
      // leaving the player in a game they cannot look around in.
      const next = reduceFocus(focus, 'lockLost');
      if (next.mode === focus.mode) return;
      focus = next;
      ambience.setActive(false);
      openPause('Mouse control was not granted. Click Resume again.');
    },
  });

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
    loop.stop();
    hidePanel();
    // Input must stop too, or Tab could reopen a panel over this error.
    input.dispose();
    ambience.dispose();
    showOverlay(
      'Signal lost',
      'The 3D context was lost and cannot continue.',
      'Reload the page to resume.',
      'error',
    );
  };

  const onVisibilityChange = (): void => {
    if (document.hidden) pause();
  };

  applyCamera(camera, position, yaw, pitch, EYE_HEIGHT);
  resize();

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(root);
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (debug !== null) {
    debug.setState(
      () =>
        `mode=${focus.mode} | zone=${zoneAt(position.x, position.z)} | x=${position.x.toFixed(2)} z=${position.z.toFixed(2)} | last=${lastAction}`,
    );
  }

  const loop = startLoop((delta) => {
    const look = input.consumeLook();

    if (focus.mode === 'playing') {
      if (look.x !== 0 || look.y !== 0) {
        const next = applyLookDelta({ yaw, pitch }, look.x, look.y, LOOK_SENSITIVITY);
        yaw = next.yaw;
        pitch = next.pitch;
      }
      const desired = stepPosition(position, yaw, input.axis(), WALK_SPEED, delta);
      position = resolveMovement(position, desired, PLAYER_RADIUS, world.colliders);
      applyCamera(camera, position, yaw, pitch, EYE_HEIGHT);
    }

    renderer.render(world.scene, camera);
    debug?.frame(delta, {
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    });

    if (firstFrame) {
      firstFrame = false;
      hideOverlay();
    }
  });

  // Attached after the loop exists so the handler can never observe a TDZ.
  canvas.addEventListener('webglcontextlost', onContextLost);

  showPanel({
    title: 'THE LOST SIGNAL',
    body: CONTROLS,
    hint: 'Click Begin to capture mouse look. Esc pauses at any time.',
    actions: [{ label: 'Begin', onSelect: requestResume }],
  });

  return {
    dispose(): void {
      loop.stop();
      resizeObserver.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      input.dispose();
      debug?.dispose();
      ambience.dispose();
      world.dispose();
      renderer.dispose();
      // Release the GL context explicitly; HMR reloads would otherwise stack contexts.
      renderer.forceContextLoss();
      canvas.remove();
      hidePanel();
      hideOverlay();
    },
  };
}
