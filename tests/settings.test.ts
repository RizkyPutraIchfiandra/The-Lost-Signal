import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  SETTINGS_SAVE_VERSION,
  clampVolume,
  parseSettings,
  serializeSettings,
} from '../src/settings/settings';
import { nextFocusIndex } from '../src/ui/focusTrap';

describe('settings', () => {
  it('defaults and clamps out-of-range volumes', () => {
    expect(clampVolume(Number.NaN)).toBe(DEFAULT_SETTINGS.volume);
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(2)).toBe(1);
    expect(clampVolume(0.35)).toBe(0.35);
  });

  it('round-trips through the serialized form', () => {
    expect(parseSettings(serializeSettings({ volume: 0.45 }))).toEqual({ volume: 0.45 });
    expect(serializeSettings({ volume: 9 })).toBe(
      JSON.stringify({ version: SETTINGS_SAVE_VERSION, volume: 1 }),
    );
  });

  it('rejects malformed documents instead of guessing', () => {
    expect(parseSettings(null)).toBeNull();
    expect(parseSettings('not json')).toBeNull();
    expect(parseSettings(JSON.stringify({ version: SETTINGS_SAVE_VERSION }))).toBeNull();
    expect(parseSettings(JSON.stringify({ version: 99, volume: 0.5 }))).toBeNull();
    expect(parseSettings(JSON.stringify({ version: SETTINGS_SAVE_VERSION, volume: 'loud' }))).toBeNull();
  });
});

describe('nextFocusIndex', () => {
  it('wraps forwards and backwards', () => {
    expect(nextFocusIndex(0, 0, false)).toBe(-1);
    expect(nextFocusIndex(3, -1, false)).toBe(0);
    expect(nextFocusIndex(3, -1, true)).toBe(2);
    expect(nextFocusIndex(3, 2, false)).toBe(0);
    expect(nextFocusIndex(3, 0, true)).toBe(2);
    expect(nextFocusIndex(3, 1, false)).toBe(2);
  });
});
