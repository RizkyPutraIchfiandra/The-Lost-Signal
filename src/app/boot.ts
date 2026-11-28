import * as THREE from 'three';
import { detectWebGL2 } from './capabilities';
import { createAmbience } from '../audio/ambience';
import {
  INTERACTABLES,
  zoneAt,
  type InteractableSpec,
} from '../content/chapter1/rooms';
import { createDebugOverlay, type DebugOverlay } from '../core/debug';
import { startLoop } from '../core/loop';
import type { Vec2 } from '../core/geometry';
import { createInput } from '../input/input';
import { reduceFocus, type FocusState } from '../input/focus';
import {
  INTERACT_RANGE,
  promptFor,
  resolveTarget,
} from '../interaction/targeting';
import { createArchivePuzzle, ARCHIVE_PUZZLE_ID } from '../puzzles/archive';
import { createEvidenceStore } from '../evidence/store';
import { createFusePuzzle, FUSE_PUZZLE_ID } from '../puzzles/fuse';
import { createTuningPuzzle, TUNING_PUZZLE_ID } from '../puzzles/tuning';
import { applyLookDelta, stepPosition } from '../player/movement';
import { resolveMovement } from '../player/collision';
import {
  browserStorage,
  loadEvidenceSave,
  saveEvidenceSave,
} from '../persistence/evidenceSave';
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
import { hideArchivePanel, showArchivePanel } from '../ui/archivePanel';
import { hideFusePanel, showFusePanel } from '../ui/fusePanel';
import { hideJournalPanel, showJournalPanel } from '../ui/journalPanel';
import { hideTuningPanel, showTuningPanel } from '../ui/tuningPanel';
import { hidePanel, showPanel } from '../ui/panels';
import { hidePrompt, showPrompt } from '../ui/prompt';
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
 * Runtime: one renderer, one world, one focus owner, one clock.
 * Interaction is implemented; puzzles, evidence and saves are not.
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
  const fusePuzzle = createFusePuzzle();
  const tuningPuzzle = createTuningPuzzle();
  const archivePuzzle = createArchivePuzzle();

  const storage = browserStorage();
  const evidenceStore = createEvidenceStore(loadEvidenceSave(storage) ?? undefined);
  evidenceStore.subscribe((state) => {
    saveEvidenceSave(storage, {
      evidence: state.evidence,
      connections: state.connections,
    });
  });

  let focus: FocusState = { mode: 'paused' };
  let position: Vec2 = { x: world.spawn.x, z: world.spawn.z };
  let yaw = world.spawn.yaw;
  let pitch = 0;
  let lastAction = 'none';
  let target: InteractableSpec | null = null;
  let powerOn = false;
  let firstFrame = true;

  fusePuzzle.subscribe((event) => {
    if (event.puzzleId !== FUSE_PUZZLE_ID) return;
    // The puzzle only announces completion; world state changes live here.
    powerOn = true;
    world.setPowered(true);
    lastAction = `power:${event.puzzleId}`;
  });

  tuningPuzzle.subscribe((event) => {
    if (event.puzzleId !== TUNING_PUZZLE_ID) return;
    evidenceStore.collect('ev-receiver-transcript');
    lastAction = `evidence:${event.puzzleId}`;
  });

  archivePuzzle.subscribe((event) => {
    if (event.puzzleId !== ARCHIVE_PUZZLE_ID) return;
    evidenceStore.collect('ev-archive-log');
    lastAction = `evidence:${event.puzzleId}`;
  });

  const debug: DebugOverlay | null = new URLSearchParams(window.location.search).has('debug')
    ? createDebugOverlay(root)
    : null;

  function setTarget(next: InteractableSpec | null): void {
    if (next === target) return;
    target = next;
    // A puzzle panel is not plain text, so its prompt says what E really does.
    const prompt = promptFor(target, target?.puzzle === undefined ? 'Inspect' : 'Use');
    if (prompt === null) hidePrompt();
    else showPrompt(prompt);
  }

  function inspect(item: InteractableSpec): void {
    const next = reduceFocus(focus, 'inspect');
    if (next.mode === focus.mode) return;
    focus = next;
    // Release the mouse after the mode change, so the lock-loss event sees
    // `inspect` and does not also open the pause menu.
    input.exitLock();
    ambience.setActive(false);
    setTarget(null);
    showPanel({
      title: item.label,
      body: item.details,
      hint: 'Press E or Return to continue.',
      actions: [{ label: 'Back', onSelect: closeInspect }],
    });
    if (item.evidenceId !== undefined) evidenceStore.collect(item.evidenceId);
    lastAction = `inspected:${item.id}`;
  }

  function closeInspect(): void {
    const next = reduceFocus(focus, 'closeInspect');
    if (next.mode === focus.mode) return;
    focus = next;
    hidePanel();
    input.requestLock();
    ambience.setActive(true);
    lastAction = 'closed';
  }

  /** Both puzzles share one focus mode, so one guard serves both. */
  function enterPuzzle(): boolean {
    const next = reduceFocus(focus, 'openPuzzle');
    if (next.mode === focus.mode) return false;
    focus = next;
    input.exitLock();
    ambience.setActive(false);
    setTarget(null);
    return true;
  }

  function openFusePuzzle(): void {
    if (!enterPuzzle()) return;
    showFusePanel({ puzzle: fusePuzzle, onClose: closePuzzle });
    lastAction = `puzzle:${FUSE_PUZZLE_ID}`;
  }

  function openTuningPuzzle(): void {
    if (!enterPuzzle()) return;
    showTuningPanel({ puzzle: tuningPuzzle, onClose: closePuzzle });
    lastAction = `puzzle:${TUNING_PUZZLE_ID}`;
  }

  function openArchivePuzzle(): void {
    if (!enterPuzzle()) return;
    showArchivePanel({ puzzle: archivePuzzle, onClose: closePuzzle });
    lastAction = `puzzle:${ARCHIVE_PUZZLE_ID}`;
  }

  function hidePuzzlePanels(): void {
    hideFusePanel();
    hideTuningPanel();
    hideArchivePanel();
  }

  function closePuzzle(): void {
    const next = reduceFocus(focus, 'closePuzzle');
    if (next.mode === focus.mode) return;
    focus = next;
    hidePuzzlePanels();
    input.requestLock();
    ambience.setActive(true);
    lastAction = 'closed';
  }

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
    setTarget(null);
    // A puzzle session keeps its state; only its panel is put away.
    hidePuzzlePanels();
    hideJournalPanel();
    openPause();
  }

  function toggleJournal(): void {
    const next = reduceFocus(focus, 'toggleJournal');
    if (next.mode === focus.mode) return;
    focus = next;

    if (focus.mode === 'journal') {
      input.exitLock();
      ambience.setActive(false);
      setTarget(null);
      showJournalPanel({ store: evidenceStore, onClose: toggleJournal });
      lastAction = 'journal';
      return;
    }

    hideJournalPanel();
    input.requestLock();
    ambience.setActive(true);
    lastAction = 'closed';
  }

  const input = createInput(canvas, {
    onPause: pause,
    onToggleJournal: toggleJournal,
    onInteract: () => {
      // E both opens and closes the inspect panel; nowhere else does anything.
      if (focus.mode === 'inspect') {
        closeInspect();
        return;
      }
      if (focus.mode !== 'playing') return;
      if (target === null) {
        lastAction = 'interact-miss';
        return;
      }
      if (target.puzzle === FUSE_PUZZLE_ID) {
        openFusePuzzle();
        return;
      }
      if (target.puzzle === TUNING_PUZZLE_ID) {
        openTuningPuzzle();
        return;
      }
      if (target.puzzle === ARCHIVE_PUZZLE_ID) {
        openArchivePuzzle();
        return;
      }
      inspect(target);
    },
    onLockChange: (locked) => {
      if (locked) return;
      const next = reduceFocus(focus, 'lockLost');
      if (next.mode === focus.mode) return;
      focus = next;
      ambience.setActive(false);
      setTarget(null);
      openPause('Mouse control was released. Click Resume to continue.');
    },
    onLockError: () => {
      // Chrome throttles re-lock right after Esc; stay paused instead of
      // leaving the player in a game they cannot look around in.
      const next = reduceFocus(focus, 'lockLost');
      if (next.mode === focus.mode) return;
      focus = next;
      ambience.setActive(false);
      setTarget(null);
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
    hidePuzzlePanels();
    hideJournalPanel();
    hidePrompt();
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
        `mode=${focus.mode} | zone=${zoneAt(position.x, position.z)} | x=${position.x.toFixed(2)} z=${position.z.toFixed(2)} | target=${target?.id ?? 'none'} | power=${powerOn ? 'on' : 'off'} | evidence=${evidenceStore.state().evidence.length} | flags=${evidenceStore.state().flags.length} | last=${lastAction}`,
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
      setTarget(resolveTarget(world.raycast(camera), INTERACT_RANGE, INTERACTABLES));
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
      hidePrompt();
      world.dispose();
      renderer.dispose();
      // Release the GL context explicitly; HMR reloads would otherwise stack contexts.
      renderer.forceContextLoss();
      canvas.remove();
      hidePanel();
      hidePuzzlePanels();
      hideJournalPanel();
      hideOverlay();
    },
  };
}
