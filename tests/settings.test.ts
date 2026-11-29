import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  MAX_SENSITIVITY,
  MIN_SENSITIVITY,
  SETTINGS_SAVE_VERSION,
  clampSensitivity,
  clampVolume,
  parseSettings,
  serializeSettings,
} from '../src/settings/settings';
import { nextFocusIndex } from '../src/ui/focusTrap';

describe('settings', () => {
  it('defaults and clamps out-of-range values', () => {
    expect(clampVolume(Number.NaN)).toBe(DEFAULT_SETTINGS.volume);
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(2)).toBe(1);
    expect(clampVolume(0.35)).toBe(0.35);
    expect(clampSensitivity(Number.NaN)).toBe(DEFAULT_SETTINGS.sensitivity);
    expect(clampSensitivity(0)).toBe(MIN_SENSITIVITY);
    expect(clampSensitivity(9)).toBe(MAX_SENSITIVITY);
    expect(clampSensitivity(1.4)).toBe(1.4);
  });

  it('round-trips through the serialized form', () => {
    const settings = { volume: 0.45, ambience: 0.6, effects: 0.75, muted: false, sensitivity: 1.4 };
    expect(parseSettings(serializeSettings(settings))).toEqual(settings);
    expect(
      serializeSettings({ ...settings, volume: 9, ambience: 9, effects: 9, sensitivity: 9 }),
    ).toBe(
      JSON.stringify({
        version: SETTINGS_SAVE_VERSION,
        volume: 1,
        ambience: 1,
        effects: 1,
        muted: false,
        sensitivity: MAX_SENSITIVITY,
      }),
    );
  });

  it('loads a volume-only save from before the audio buses', () => {
    expect(
      parseSettings(JSON.stringify({ version: 1, volume: 0.5 })),
    ).toEqual({
      volume: 0.5,
      ambience: 0.5,
      effects: 0.5,
      muted: false,
      sensitivity: DEFAULT_SETTINGS.sensitivity,
    });
  });

  it('rejects malformed documents instead of guessing', () => {
    expect(parseSettings(null)).toBeNull();
    expect(parseSettings('not json')).toBeNull();
    expect(parseSettings(JSON.stringify({ version: SETTINGS_SAVE_VERSION }))).toBeNull();
    expect(parseSettings(JSON.stringify({ version: 99, volume: 0.5 }))).toBeNull();
    expect(parseSettings(JSON.stringify({ version: SETTINGS_SAVE_VERSION, volume: 'loud' }))).toBeNull();
    expect(
      parseSettings(JSON.stringify({ version: SETTINGS_SAVE_VERSION, volume: 0.5, sensitivity: 'fast' })),
    ).toBeNull();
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
