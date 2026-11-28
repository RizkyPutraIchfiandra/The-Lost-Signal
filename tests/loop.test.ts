import { describe, expect, it } from 'vitest';
import { frameDelta, MAX_DELTA_SECONDS } from '../src/core/loop';

describe('frameDelta', () => {
  it('converts milliseconds to seconds', () => {
    expect(frameDelta(1016, 1000)).toBeCloseTo(0.016, 6);
  });

  it('clamps a long stall so movement cannot teleport', () => {
    expect(frameDelta(6000, 1000)).toBe(MAX_DELTA_SECONDS);
  });

  it('returns zero for an unchanged clock', () => {
    expect(frameDelta(1000, 1000)).toBe(0);
  });

  it('returns zero for a backwards or invalid clock', () => {
    expect(frameDelta(900, 1000)).toBe(0);
    expect(frameDelta(Number.NaN, 1000)).toBe(0);
  });
});
