import { describe, expect, it } from 'vitest';
import { percentile } from '../src/core/debug';

describe('percentile', () => {
  it('returns zero for an empty sample set', () => {
    expect(percentile([], 0.5)).toBe(0);
  });

  it('uses nearest-rank without reordering the caller array', () => {
    const samples = [10, 1, 5, 3];
    expect(percentile(samples, 0.5)).toBe(5);
    expect(samples).toEqual([10, 1, 5, 3]);
  });

  it('picks the highest sample at p99', () => {
    expect(percentile([1, 2, 3, 4], 0.99)).toBe(4);
  });

  it('clamps out-of-range fractions', () => {
    expect(percentile([1, 2, 3], -1)).toBe(1);
    expect(percentile([1, 2, 3], 5)).toBe(3);
  });
});
