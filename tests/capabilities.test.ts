import { describe, expect, it } from 'vitest';
import { detectWebGL2 } from '../src/app/capabilities';

describe('detectWebGL2', () => {
  it('reports webgl2 when a context is returned', () => {
    expect(detectWebGL2(() => ({}))).toBe('webgl2');
  });

  it('reports unsupported when the context is null', () => {
    expect(detectWebGL2(() => null)).toBe('unsupported');
  });

  it('reports unsupported when probing throws', () => {
    expect(
      detectWebGL2(() => {
        throw new Error('blocked by policy');
      }),
    ).toBe('unsupported');
  });

  it('calls the factory exactly once', () => {
    let calls = 0;
    detectWebGL2(() => {
      calls += 1;
      return {};
    });
    expect(calls).toBe(1);
  });
});
