import { describe, expect, it } from 'vitest';
import { liveRegion } from '../src/ui/status';

describe('liveRegion', () => {
  it('announces progress politely without interrupting', () => {
    expect(liveRegion('loading')).toEqual({ role: 'status', live: 'polite' });
  });

  it('announces failures assertively', () => {
    expect(liveRegion('error')).toEqual({ role: 'alert', live: 'assertive' });
  });
});
