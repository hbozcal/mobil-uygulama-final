import { describe, expect, it } from 'vitest';
import { createPollBackoff, nextPollBackoff, resetPollBackoff } from './pollBackoff';

describe('pollBackoff', () => {
  it('starts at min', () => {
    const s = createPollBackoff(4000, 60_000);
    expect(s.intervalMs).toBe(4000);
  });

  it('grows toward max', () => {
    let s = createPollBackoff(4000, 60_000);
    for (let i = 0; i < 8; i++) s = nextPollBackoff(s);
    expect(s.intervalMs).toBeLessThanOrEqual(60_000 * 1.2);
    expect(s.intervalMs).toBeGreaterThan(4000);
  });

  it('resets to min', () => {
    let s = createPollBackoff(4000, 60_000);
    s = nextPollBackoff(s);
    s = nextPollBackoff(s);
    s = resetPollBackoff(s);
    expect(s.intervalMs).toBe(4000);
  });
});
