import type { StorageLike } from '../persistence/evidenceSave';

export interface Settings {
  /** Master level; every other channel is multiplied by it. 0 is muted. */
  readonly volume: number;
  /** Room tone and atmosphere, relative to the master. */
  readonly ambience: number;
  /** Footsteps, clicks, doors and puzzle cues, relative to the master. */
  readonly effects: number;
  /** Cuts every channel without losing the slider positions. */
  readonly muted: boolean;
  /** Multiplies the base look sensitivity; 1 keeps the authored feel. */
  readonly sensitivity: number;
}

export const DEFAULT_SETTINGS: Settings = {
  volume: 0.8,
  ambience: 0.7,
  effects: 0.9,
  muted: false,
  sensitivity: 1,
};
export const MIN_SENSITIVITY = 0.5;
export const MAX_SENSITIVITY = 2;
export const SETTINGS_SAVE_KEY = 'the-lost-signal:settings';
export const SETTINGS_SAVE_VERSION = 2;

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.volume;
  return Math.min(Math.max(value, 0), 1);
}

export function clampSensitivity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS.sensitivity;
  return Math.min(Math.max(value, MIN_SENSITIVITY), MAX_SENSITIVITY);
}

/** Version 1 had one volume slider; the new buses inherit it on load. */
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
  const version = record['version'];
  if (version !== 1 && version !== SETTINGS_SAVE_VERSION) return null;
  if (typeof record['volume'] !== 'number') return null;
  for (const key of ['ambience', 'effects', 'sensitivity']) {
    if (record[key] !== undefined && typeof record[key] !== 'number') return null;
  }
  if (record['muted'] !== undefined && typeof record['muted'] !== 'boolean') return null;

  const volume = clampVolume(record['volume']);
  const legacy = version === 1;
  return {
    volume,
    ambience: legacy
      ? volume
      : typeof record['ambience'] === 'number'
        ? clampVolume(record['ambience'])
        : DEFAULT_SETTINGS.ambience,
    effects: legacy
      ? volume
      : typeof record['effects'] === 'number'
        ? clampVolume(record['effects'])
        : DEFAULT_SETTINGS.effects,
    muted: record['muted'] === true,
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
    ambience: clampVolume(settings.ambience),
    effects: clampVolume(settings.effects),
    muted: settings.muted,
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
