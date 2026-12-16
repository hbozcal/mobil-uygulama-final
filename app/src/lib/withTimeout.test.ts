import { describe, expect, it, vi } from 'vitest';
import { withTimeout } from './withTimeout';

describe('withTimeout', () => {
  it('resolves when promise finishes in time', async () => {
    await expect(withTimeout(Promise.resolve(42), 1000)).resolves.toBe(42);
  });

  it('rejects when promise exceeds budget', async () => {
    vi.useFakeTimers();
    const slow = new Promise<number>((resolve) => {
      setTimeout(() => resolve(1), 5000);
    });
    const p = withTimeout(slow, 100, 'budget');
    const assertion = expect(p).rejects.toThrow('budget');
    await vi.advanceTimersByTimeAsync(150);
    await assertion;
    vi.useRealTimers();
  });

  it('does not surface a rejection that arrives after timeout', async () => {
    vi.useFakeTimers();
    const slow = new Promise<number>((_resolve, reject) => {
      setTimeout(() => reject(new Error('late')), 5_000);
    });
    const p = withTimeout(slow, 100, 'budget');
    const assertion = expect(p).rejects.toThrow('budget');
    await vi.advanceTimersByTimeAsync(150);
    await assertion;
    await vi.advanceTimersByTimeAsync(6_000);
    vi.useRealTimers();
  });
});
