import { describe, expect, it } from 'vitest';
import { ApiError, AppError, NetworkError, OfflineError, toAppError } from './errors';

describe('toAppError', () => {
  it('passes through AppError', () => {
    const e = new OfflineError();
    expect(toAppError(e)).toBe(e);
  });

  it('maps network-ish messages', () => {
    const e = toAppError(new Error('Failed to fetch'));
    expect(e).toBeInstanceOf(NetworkError);
    expect(e.code).toBe('NETWORK');
  });

  it('maps timeout', () => {
    expect(toAppError(new Error('timeout aborted')).code).toBe('TIMEOUT');
  });

  it('wraps unknown', () => {
    const e = toAppError('x');
    expect(e).toBeInstanceOf(AppError);
    expect(e.code).toBe('UNKNOWN');
  });
});

describe('ApiError', () => {
  it('keeps status', () => {
    const e = new ApiError('UNAUTHORIZED', 401, { path: '/v1/x' });
    expect(e.status).toBe(401);
    expect(e.name).toBe('ApiError');
  });
});
