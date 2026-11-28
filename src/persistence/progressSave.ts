/** Chapter progress that cannot be derived from the evidence save. */
import { EVIDENCE_SAVE_KEY, type StorageLike } from './evidenceSave';

export const PROGRESS_SAVE_KEY = 'the-lost-signal:chapter1-progress';
export const PROGRESS_SAVE_VERSION = 1;

export interface ProgressSeed {
  readonly power: boolean;
  readonly receiver: boolean;
  readonly archive: boolean;
  readonly chapterComplete: boolean;
}

export const EMPTY_PROGRESS: ProgressSeed = {
  power: false,
  receiver: false,
  archive: false,
  chapterComplete: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** A wrong version starts the chapter fresh; a flag that is not `true` is not done. */
export function parseProgressSave(raw: string | null): ProgressSeed | null {
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || parsed.version !== PROGRESS_SAVE_VERSION) return null;
  if (!isRecord(parsed.progress) || Array.isArray(parsed.progress)) return null;

  const progress = parsed.progress;
  const flag = (key: keyof ProgressSeed): boolean => progress[key] === true;
  return {
    power: flag('power'),
    receiver: flag('receiver'),
    archive: flag('archive'),
    chapterComplete: flag('chapterComplete'),
  };
}

export function serializeProgressSave(seed: ProgressSeed): string {
  return JSON.stringify({ version: PROGRESS_SAVE_VERSION, progress: seed });
}

export function loadProgressSave(storage: StorageLike | null): ProgressSeed | null {
  if (storage === null) return null;
  try {
    return parseProgressSave(storage.getItem(PROGRESS_SAVE_KEY));
  } catch {
    return null;
  }
}

export function saveProgressSave(storage: StorageLike | null, seed: ProgressSeed): void {
  if (storage === null) return;
  try {
    storage.setItem(PROGRESS_SAVE_KEY, serializeProgressSave(seed));
  } catch {
    // A full or blocked quota only costs the save, never the session.
  }
}

/** New Game clears chapter data; preferences live under their own key. */
export function clearChapterSaves(storage: StorageLike | null): void {
  if (storage === null) return;
  try {
    storage.removeItem?.(EVIDENCE_SAVE_KEY);
    storage.removeItem?.(PROGRESS_SAVE_KEY);
  } catch {
    // Blocked storage already means nothing was saved there.
  }
}
