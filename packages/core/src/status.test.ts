import { describe, expect, it } from 'vitest';
import { canTransition, mergeStatus, normalizeStatus } from './status';

describe('normalizeStatus', () => {
  it('maps known and legacy values', () => {
    expect(normalizeStatus('open')).toBe('open');
    expect(normalizeStatus('responded')).toBe('responded');
    expect(normalizeStatus('completed')).toBe('completed');
    expect(normalizeStatus('closed')).toBe('completed');
    expect(normalizeStatus(undefined)).toBe('open');
  });
});

describe('mergeStatus', () => {
  it('keeps the more advanced status', () => {
    expect(mergeStatus('open', 'responded')).toBe('responded');
    expect(mergeStatus('responded', 'open')).toBe('responded');
    expect(mergeStatus('responded', 'completed')).toBe('completed');
    expect(mergeStatus('completed', 'open')).toBe('completed');
  });
});

describe('canTransition', () => {
  it('allows same or forward transitions only', () => {
    expect(canTransition('open', 'open')).toBe(true);
    expect(canTransition('open', 'responded')).toBe(true);
    expect(canTransition('open', 'completed')).toBe(true);
    expect(canTransition('responded', 'open')).toBe(false);
    expect(canTransition('completed', 'responded')).toBe(false);
  });
});