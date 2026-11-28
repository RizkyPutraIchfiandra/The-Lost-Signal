import type { StorageLike } from '../persistence/evidenceSave';

export interface Settings {
  /** 0 is muted, 1 is the authored level. */
  readonly volume: number;
  /** Multiplies the base look sensitivity; 1 keeps the authored feel. */
  readonly sensitivity: number;
}

export const DEFAULT_SETTINGS: Settings = { volume: 0.8, sensitivity: 1 };
export const MIN_SENSITIVITY = 0.5;
export const MAX_SENSITIVITY = 2;
export const SETTINGS_SAVE_KEY = 'the-lost-signal:settings';
export const SETTINGS_SAVE_VERSION = 1;

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.volume;
  return Math.min(Math.max(value, 0), 1);
}

export function clampSensitivity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.sensitivity;
  return Math.min(Math.max(value, MIN_SENSITIVITY), MAX_SENSITIVITY);
}

export function parseSettings(raw: string | null): Settings | null {
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== 'object' || parsed === null) return null;
  const record = parsed as Record<string, unknown>;
  if (record['version'] !== SETTINGS_SAVE_VERSION) return null;
  if (typeof record['volume'] !== 'number') return null;
  // Saves written before the sensitivity slider had no such field.
  if (record['sensitivity'] !== undefined && typeof record['sensitivity'] !== 'number') return null;

  return {
    volume: clampVolume(record['volume']),
    sensitivity: clampSensitivity(
      typeof record['sensitivity'] === 'number'
        ? record['sensitivity']
        : DEFAULT_SETTINGS.sensitivity,
    ),
  };
}

export function serializeSettings(settings: Settings): string {
  return JSON.stringify({
    version: SETTINGS_SAVE_VERSION,
    volume: clampVolume(settings.volume),
    sensitivity: clampSensitivity(settings.sensitivity),
  });
}

export function loadSettings(storage: StorageLike | null): Settings | null {
  if (storage === null) return null;
  try {
    return parseSettings(storage.getItem(SETTINGS_SAVE_KEY));
  } catch {
    return null;
  }
}

export function saveSettings(storage: StorageLike | null, settings: Settings): void {
  if (storage === null) return;
  try {
    storage.setItem(SETTINGS_SAVE_KEY, serializeSettings(settings));
  } catch {
    // A full or blocked quota only costs the preference, never the session.
  }
}
