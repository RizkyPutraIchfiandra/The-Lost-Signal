import * as THREE from 'three';
import { detectWebGL2 } from './capabilities';
import { createAmbience } from '../audio/ambience';
import { createEffects } from '../audio/effects';
import { createMusic } from '../audio/music';
import {
  INTERACTABLES,
  zoneAt,
  type InteractableSpec,
} from '../content/chapter1/rooms';
import { evidenceById } from '../content/chapter1/evidence';
import {
  CHAPTER_CREDITS,
  CHAPTER_REVEAL,
  INVESTIGATOR_CALLSIGN,
  OPENING_TRANSMISSION,
  audioLogById,
} from '../content/chapter1/narrative';
import { chapterReady, objectiveStatuses, type ChapterProgress } from '../narrative/objectives';
import { createVoice } from '../audio/voice';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../settings/settings';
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
  EMPTY_PROGRESS,
  clearChapterSaves,
  loadProgressSave,
  saveProgressSave,
} from '../persistence/progressSave';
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
import { createPostFx } from '../rendering/postfx';
import { hideArchivePanel, showArchivePanel } from '../ui/archivePanel';
import { hideFusePanel, showFusePanel } from '../ui/fusePanel';
import { hideJournalPanel, showJournalPanel } from '../ui/journalPanel';
import { hideTuningPanel, showTuningPanel } from '../ui/tuningPanel';
import { hidePanel, showPanel, type PanelHandle } from '../ui/panels';
import { hideSettingsPanel, showSettingsPanel } from '../ui/settingsPanel';
import { hidePrompt, showPrompt } from '../ui/prompt';
import { ensureReticle, setReticleTargeting } from '../ui/reticle';
import { hideOverlay, showOverlay } from '../ui/status';
import { createHud } from '../ui/hud';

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

/** The header is line 0 in every panel that carries a transcript. */
const TRANSCRIPT_START = 1;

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
  ensureReticle(root);

  const storage = browserStorage();
  const savedProgress = loadProgressSave(storage) ?? EMPTY_PROGRESS;

  const world = createWorld({ renderer });
  const camera = createCamera();
  const postFx = createPostFx(renderer, world.scene, camera);
  const ambience = createAmbience();
  const effects = createEffects();
  const music = createMusic();
  const voice = createVoice();
  const hud = createHud(root);
  let settings = loadSettings(storage) ?? DEFAULT_SETTINGS;

  function applyAudio(next: Settings): void {
    const master = next.muted ? 0 : next.volume;
    ambience.setVolume(master * next.ambience);
    effects.setVolume(master * next.effects);
    music.setVolume(master * next.ambience);
    voice.setVolume(master);
  }
  applyAudio(settings);

  const fusePuzzle = createFusePuzzle(savedProgress.power);
  const tuningPuzzle = createTuningPuzzle(savedProgress.receiver);
  const archivePuzzle = createArchivePuzzle(savedProgress.archive);
  if (savedProgress.power) world.setPowered(true);

  const evidenceStore = createEvidenceStore(loadEvidenceSave(storage) ?? undefined);
  /** Only ids added after load should raise a toast. */
  const filedEvidence = new Set(evidenceStore.state().evidence);
  evidenceStore.subscribe((state) => {
    saveEvidenceSave(storage, {
      evidence: state.evidence,
      connections: state.connections,
    });
    for (const id of state.evidence) {
      if (filedEvidence.has(id)) continue;
      filedEvidence.add(id);
      notify(`EVIDENCE FILED — ${evidenceById(id)?.title ?? id}`);
      effects.play('paper');
    }
  });
  // Progress and evidence save separately; a cleared evidence key must not
  // leave a solved puzzle without its transcript.
  if (tuningPuzzle.state().solved) evidenceStore.collect('ev-receiver-transcript');
  if (archivePuzzle.state().solved) evidenceStore.collect('ev-archive-log');

  let focus: FocusState = { mode: 'paused' };
  let position: Vec2 = { x: world.spawn.x, z: world.spawn.z };
  let yaw = world.spawn.yaw;
  let pitch = 0;
  let lastAction = 'none';
  let target: InteractableSpec | null = null;
  let powerOn = savedProgress.power;
  let chapterDone = savedProgress.chapterComplete;
  let revealSeen = chapterDone;
  let firstFrame = true;
  let elapsed = 0;
  let stepDistance = 0;
  let hudClock = 0;
  let objectivesDone = -1;

  /** Every corner toast gets the same chime. */
  function notify(text: string): void {
    hud.toast(text);
    effects.play('notify');
  }

  function persistProgress(): void {
    saveProgressSave(storage, {
      power: powerOn,
      receiver: tuningPuzzle.state().solved,
      archive: archivePuzzle.state().solved,
      chapterComplete: chapterDone,
    });
  }

  function chapterProgress(): ChapterProgress {
    return {
      power: powerOn,
      receiver: tuningPuzzle.state().solved,
      archive: archivePuzzle.state().solved,
      archiveLink: evidenceStore.state().connections.includes('link-array-archive'),
    };
  }

  fusePuzzle.subscribe((event) => {
    if (event.puzzleId !== FUSE_PUZZLE_ID) return;
    // The puzzle only announces completion; world state changes live here.
    powerOn = true;
    world.setPowered(true);
    lastAction = `power:${event.puzzleId}`;
    effects.play('power');
    notify('POWER RESTORED — corridor lights online');
    persistProgress();
  });

  tuningPuzzle.subscribe((event) => {
    if (event.puzzleId !== TUNING_PUZZLE_ID) return;
    evidenceStore.collect('ev-receiver-transcript');
    lastAction = `evidence:${event.puzzleId}`;
    effects.play('success');
    persistProgress();
  });

  archivePuzzle.subscribe((event) => {
    if (event.puzzleId !== ARCHIVE_PUZZLE_ID) return;
    evidenceStore.collect('ev-archive-log');
    lastAction = `evidence:${event.puzzleId}`;
    effects.play('success');
    persistProgress();
  });

  const debug: DebugOverlay | null = new URLSearchParams(window.location.search).has('debug')
    ? createDebugOverlay(root)
    : null;

  function setTarget(next: InteractableSpec | null): void {
    if (next === target) return;
    target = next;
    world.setHighlight(next?.id ?? null);
    // A puzzle panel is not plain text, so its prompt says what E really does.
    const verb =
      target?.puzzle !== undefined ? 'Use' : target?.audioLogId !== undefined ? 'Listen' : 'Inspect';
    const prompt = promptFor(target, verb);
    if (prompt === null) hidePrompt();
    else showPrompt(prompt);
    setReticleTargeting(next !== null);
  }

  /** Room tone steps back under a voice line so the transcript stays legible. */
  function playVoice(base: string, lineCount: number, panel: PanelHandle): void {
    ambience.setDucked(true);
    music.setDucked(true);
    voice.play(base, lineCount, (index) => {
      panel.setActiveLine(index === null ? null : TRANSCRIPT_START + index);
      if (index === null) {
        ambience.setDucked(false);
        music.setDucked(false);
      }
    });
  }

  function presentReveal(): void {
    const next = reduceFocus(focus, 'openReveal');
    if (next.mode === focus.mode) return;
    focus = next;
    input.exitLock();
    ambience.setActive(false);
    setTarget(null);
    hidePanel();
    hideJournalPanel();
    const panel = showPanel({
      title: CHAPTER_REVEAL.title,
      body: [
        `— ${CHAPTER_REVEAL.label} · ${CHAPTER_REVEAL.timestamp} · ${CHAPTER_REVEAL.frequency} —`,
        ...CHAPTER_REVEAL.transcript,
        '',
        CHAPTER_REVEAL.closing,
      ],
      hint: 'Chapter 1 is complete. Close to finish the chapter.',
      actions: [{ label: 'Close', onSelect: closeReveal }],
    });
    playVoice(CHAPTER_REVEAL.audioBase, CHAPTER_REVEAL.transcript.length, panel);
    effects.play('signal');
    lastAction = 'reveal';
  }

  function maybePresentReveal(): void {
    if (revealSeen || chapterDone || focus.mode !== 'playing' || !chapterReady(chapterProgress())) {
      return;
    }
    presentReveal();
  }

  /** The reveal closes into an end card; the end card closes back into play. */
  function closeReveal(): void {
    if (focus.mode !== 'reveal') return;
    voice.stop();
    chapterDone = true;
    persistProgress();
    showPanel({
      title: CHAPTER_CREDITS.title,
      body: [...CHAPTER_CREDITS.lines, '', CHAPTER_CREDITS.closing],
      hint: 'Chapter 1 ends here. Return to the station whenever you are ready.',
      actions: [{ label: 'Return to the station', onSelect: finishChapter }],
    });
    lastAction = 'credits';
  }

  function finishChapter(): void {
    const next = reduceFocus(focus, 'closeReveal');
    if (next.mode === focus.mode) return;
    focus = next;
    revealSeen = true;
    hidePanel();
    input.requestLock();
    ambience.setActive(true);
    effects.setActive(true);
    lastAction = 'chapter-end';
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
    const audio = item.audioLogId === undefined ? undefined : audioLogById(item.audioLogId);
    const panel = showPanel({
      title: audio?.title ?? item.label,
      body:
        audio === undefined
          ? item.details
          : [
              `— ${audio.title} · ${audio.timestamp} —`,
              ...audio.transcript,
              '',
              audio.source,
            ],
      hint: 'Press E or Return to continue.',
      actions: [{ label: 'Back', onSelect: closeInspect }],
    });
    effects.play('open');
    if (item.evidenceId !== undefined) evidenceStore.collect(item.evidenceId);
    if (audio !== undefined) playVoice(audio.audioBase, audio.transcript.length, panel);
    else effects.play(item.evidenceId !== undefined ? 'paper' : 'tick');
    lastAction = `inspected:${item.id}`;
  }

  function closeInspect(): void {
    const next = reduceFocus(focus, 'closeInspect');
    if (next.mode === focus.mode) return;
    focus = next;
    voice.stop();
    hidePanel();
    effects.play('close');
    input.requestLock();
    ambience.setActive(true);
    effects.setActive(true);
    lastAction = 'closed';
    maybePresentReveal();
  }

  /** Both puzzles share one focus mode, so one guard serves both. */
  function enterPuzzle(): boolean {
    const next = reduceFocus(focus, 'openPuzzle');
    if (next.mode === focus.mode) return false;
    focus = next;
    input.exitLock();
    ambience.setActive(false);
    setTarget(null);
    effects.play('open');
    return true;
  }

  function openFusePuzzle(): void {
    if (!enterPuzzle()) return;
    showFusePanel({ puzzle: fusePuzzle, onClose: closePuzzle });
    lastAction = `puzzle:${FUSE_PUZZLE_ID}`;
  }

  function openTuningPuzzle(): void {
    if (!enterPuzzle()) return;
    showTuningPanel({
      puzzle: tuningPuzzle,
      onClose: closePuzzle,
      onNudge: () => effects.play('static'),
      onMiss: () => effects.play('static'),
    });
    effects.play('static');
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
    effects.play('close');
    input.requestLock();
    ambience.setActive(true);
    effects.setActive(true);
    lastAction = 'closed';
    maybePresentReveal();
  }

  function playOpening(panel: PanelHandle): void {
    playVoice(OPENING_TRANSMISSION.audioBase, OPENING_TRANSMISSION.transcript.length, panel);
  }

  function newGame(): void {
    // The runtime owns live puzzle state, so a fresh chapter starts from a reload.
    clearChapterSaves(storage);
    window.location.reload();
  }

  function requestResume(): void {
    const next = reduceFocus(focus, 'resume');
    if (next.mode === focus.mode) return;
    focus = next;
    voice.stop();
    hideSettingsPanel();
    hidePanel();
    input.requestLock();
    ambience.setActive(true);
    effects.setActive(true);
    maybePresentReveal();
  }

  function openSettings(returnTo: 'pause' | 'title' = 'pause'): void {
    hidePanel();
    showSettingsPanel({
      settings,
      onChange: (next) => {
        settings = next;
        applyAudio(settings);
        saveSettings(storage, settings);
      },
      onClose: () => {
        hideSettingsPanel();
        if (returnTo === 'title') showTitle();
        else openPause();
      },
    });
    lastAction = 'settings';
  }

  function openPause(note?: string): void {
    showPanel({
      title: 'PAUSED',
      body: CONTROLS,
      hint: note ?? 'Progress saves automatically after each discovery.',
      actions: [
        { label: 'Resume', onSelect: requestResume },
        { label: 'Settings', onSelect: openSettings },
        { label: 'Main Menu', onSelect: showTitle },
      ],
    });
  }

  function pause(): void {
    // Esc inside settings steps back to the pause menu instead of doing nothing.
    if (focus.mode === 'paused' && document.getElementById('ui-settings') !== null) {
      hideSettingsPanel();
      openPause();
      return;
    }

    const next = reduceFocus(focus, 'pause');
    if (next.mode === focus.mode) return;
    focus = next;
    voice.stop();
    input.exitLock();
    ambience.setActive(false);
    setTarget(null);
    // A puzzle session keeps its state; only its panel is put away.
    hidePuzzlePanels();
    hideJournalPanel();
    hideSettingsPanel();
    openPause();
    effects.play('open');
  }

  function toggleJournal(): void {
    const next = reduceFocus(focus, 'toggleJournal');
    if (next.mode === focus.mode) return;
    focus = next;

    if (focus.mode === 'journal') {
      input.exitLock();
      ambience.setActive(false);
      setTarget(null);
      showJournalPanel({
        store: evidenceStore,
        objectives: () => objectiveStatuses(chapterProgress()),
        onClose: toggleJournal,
      });
      effects.play('open');
      lastAction = 'journal';
      return;
    }

    hideJournalPanel();
    effects.play('close');
    input.requestLock();
    ambience.setActive(true);
    effects.setActive(true);
    lastAction = 'closed';
    maybePresentReveal();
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
        // A miss is feedback-free: a failure tone would punish looking around.
        lastAction = 'interact-miss';
        return;
      }
      world.flash(target.id);
      effects.play('click');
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

  // Every panel button gets the same quiet click; the UI never has one sound
  // per component.
  const onUiClick = (event: MouseEvent): void => {
    if (event.target instanceof Element && event.target.closest('button') !== null) {
      effects.play('click');
    }
  };
  root.addEventListener('click', onUiClick);

  // Browsers only allow audio after a gesture; the first one starts the score.
  const onFirstGesture = (): void => {
    music.start();
    effects.setActive(true);
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  };
  window.addEventListener('pointerdown', onFirstGesture);
  window.addEventListener('keydown', onFirstGesture);

  const resize = (): void => {
    const width = root.clientWidth || window.innerWidth;
    const height = root.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);
    postFx.setSize(width, height, renderer.getPixelRatio());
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
    effects.dispose();
    music.dispose();
    voice.dispose();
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
        `mode=${focus.mode} | zone=${zoneAt(position.x, position.z)} | x=${position.x.toFixed(2)} z=${position.z.toFixed(2)} | yaw=${yaw.toFixed(2)} pitch=${pitch.toFixed(2)} | target=${target?.id ?? 'none'} | power=${powerOn ? 'on' : 'off'} | evidence=${evidenceStore.state().evidence.length} | flags=${evidenceStore.state().flags.length} | last=${lastAction}`,
    );
  }

  const loop = startLoop((delta) => {
    elapsed += delta;
    world.update(elapsed);
    const look = input.consumeLook();

    if (focus.mode === 'playing') {
      if (look.x !== 0 || look.y !== 0) {
        const next = applyLookDelta(
          { yaw, pitch },
          look.x,
          look.y,
          LOOK_SENSITIVITY * settings.sensitivity,
        );
        yaw = next.yaw;
        pitch = next.pitch;
      }
      const before = position;
      const desired = stepPosition(position, yaw, input.axis(), WALK_SPEED, delta);
      position = resolveMovement(position, desired, PLAYER_RADIUS, world.colliders);
      const moved = Math.hypot(position.x - before.x, position.z - before.z);
      if (moved > 0.0001) {
        stepDistance += moved;
        if (stepDistance >= 0.82) {
          stepDistance = 0;
          effects.play('step');
        }
      }
      applyCamera(camera, position, yaw, pitch, EYE_HEIGHT);
      setTarget(resolveTarget(world.raycast(camera), INTERACT_RANGE, INTERACTABLES));
    }

    effects.setListener(position.x, position.z, yaw);
    hud.setVisible(focus.mode === 'playing');
    hudClock += delta;
    if (hudClock >= 0.2) {
      hudClock = 0;
      const statuses = objectiveStatuses(chapterProgress());
      const done = statuses.filter((item) => item.done).length;
      // The first sync only records loaded progress; later gains are announced.
      if (objectivesDone >= 0 && done > objectivesDone) notify('OBJECTIVE UPDATED');
      objectivesDone = done;
      hud.sync(statuses, zoneAt(position.x, position.z));
    }

    renderer.info.reset();
    postFx.render(world.scene, camera, elapsed);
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

  const hasSave = loadEvidenceSave(storage) !== null || loadProgressSave(storage) !== null;

  function showTitle(): void {
    focus = { mode: 'paused' };
    input.exitLock();
    ambience.setActive(false);
    hidePanel();
    hideSettingsPanel();
    const titlePanel = showPanel({
      title: 'THE LOST SIGNAL',
      body: [
        `— ${OPENING_TRANSMISSION.label} · ${OPENING_TRANSMISSION.frequency} —`,
        ...OPENING_TRANSMISSION.transcript,
        '',
        `Assigned investigator: ${INVESTIGATOR_CALLSIGN}`,
        '',
        ...CONTROLS,
      ],
      hint: hasSave
        ? 'Continue restores the last session. New Game clears saved progress.'
        : 'Begin captures mouse look; Esc pauses at any time.',
      actions: [
        hasSave
          ? { label: 'Continue', onSelect: requestResume }
          : { label: 'Begin', onSelect: requestResume },
        { label: 'New Game', onSelect: newGame },
        { label: 'Settings', onSelect: () => openSettings('title') },
        {
          label: 'Listen',
          onSelect: () => {
            playOpening(titlePanel);
          },
        },
      ],
    });
  }

  // Dev-only still camera for screenshots: ?shot=x,z,yaw,pitch skips the title
  // screen and renders the powered facility from that pose.
  const shot = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get('shot')?.split(',').map(Number)
    : undefined;
  if (shot !== undefined && shot.length >= 3 && shot.every(Number.isFinite)) {
    position = { x: shot[0] ?? position.x, z: shot[1] ?? position.z };
    yaw = shot[2] ?? yaw;
    pitch = shot[3] ?? 0;
    world.setPowered(true);
    applyCamera(camera, position, yaw, pitch, EYE_HEIGHT);
    void world.ready.then(() => document.body.setAttribute('data-ready', '1'));
  } else {
    showTitle();
  }

  return {
    dispose(): void {
      loop.stop();
      resizeObserver.disconnect();
      postFx.dispose();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      root.removeEventListener('click', onUiClick);
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      input.dispose();
      debug?.dispose();
      hud.dispose();
      ambience.dispose();
      effects.dispose();
      music.dispose();
      voice.dispose();
      hidePrompt();
      world.dispose();
      renderer.dispose();
      // Release the GL context explicitly; HMR reloads would otherwise stack contexts.
      renderer.forceContextLoss();
      canvas.remove();
      hidePanel();
      hidePuzzlePanels();
      hideJournalPanel();
      hideSettingsPanel();
      hideOverlay();
    },
  };
}
