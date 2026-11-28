import { moveVector, type MoveInput } from '../player/movement';

const MOVE_CODES = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
]);

export interface InputHandlers {
  onPause(): void;
  onToggleJournal(): void;
  onInteract(): void;
  onLockChange(locked: boolean): void;
  onLockError(): void;
}

export interface Input {
  axis(): MoveInput;
  consumeLook(): { x: number; y: number };
  isLocked(): boolean;
  requestLock(): void;
  exitLock(): void;
  dispose(): void;
}

/**
 * Translates raw browser events into intents. It never decides what an intent
 * means; the focus machine and the caller do.
 */
export function createInput(canvas: HTMLElement, handlers: InputHandlers): Input {
  const pressed = new Set<string>();
  let lookX = 0;
  let lookY = 0;

  const onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    const interactive = target instanceof HTMLElement && target.closest('button, a, input, select, textarea') !== null;
    // Range and text fields need their own arrow-key handling.
    const typing = target instanceof HTMLElement && target.closest('input, select, textarea') !== null;

    if (event.code === 'Tab') {
      // Inside a dialog, Tab must move focus, not toggle the journal.
      if (interactive) return;
      event.preventDefault();
      handlers.onToggleJournal();
      return;
    }
    if (event.code === 'Escape') {
      handlers.onPause();
      return;
    }
    if (event.code === 'KeyE') {
      if (!event.repeat) handlers.onInteract();
      return;
    }
    if (!MOVE_CODES.has(event.code)) return;
    if (typing) return;
    pressed.add(event.code);
    if (event.code.startsWith('Arrow')) event.preventDefault();
  };

  const onKeyUp = (event: KeyboardEvent): void => {
    pressed.delete(event.code);
  };

  const onBlur = (): void => {
    pressed.clear();
  };

  const onMouseMove = (event: MouseEvent): void => {
    if (document.pointerLockElement !== canvas) return;
    lookX += event.movementX;
    lookY += event.movementY;
  };

  const onLockChange = (): void => {
    handlers.onLockChange(document.pointerLockElement === canvas);
  };

  const onLockError = (): void => {
    handlers.onLockError();
  };

  const axis = (): MoveInput => {
    const forward =
      (pressed.has('KeyW') || pressed.has('ArrowUp') ? 1 : 0) -
      (pressed.has('KeyS') || pressed.has('ArrowDown') ? 1 : 0);
    const right =
      (pressed.has('KeyD') || pressed.has('ArrowRight') ? 1 : 0) -
      (pressed.has('KeyA') || pressed.has('ArrowLeft') ? 1 : 0);
    return moveVector(forward, right);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onLockChange);
  document.addEventListener('pointerlockerror', onLockError);

  return {
    axis,

    consumeLook(): { x: number; y: number } {
      const look = { x: lookX, y: lookY };
      lookX = 0;
      lookY = 0;
      return look;
    },

    isLocked(): boolean {
      return document.pointerLockElement === canvas;
    },

    requestLock(): void {
      const pending: unknown = canvas.requestPointerLock();
      // Chrome returns a promise that rejects when the gesture requirement is unmet.
      if (pending instanceof Promise) void pending.catch(() => undefined);
    },

    exitLock(): void {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    },

    dispose(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('pointerlockerror', onLockError);
      pressed.clear();
    },
  };
}
