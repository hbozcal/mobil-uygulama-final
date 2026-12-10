import { afterEach, describe, expect, it } from 'vitest';
import {
  getDemoOtpHint,
  isDemoInviteCode,
  otpMatches,
} from './contactPrivacy';

const g = globalThis as { __DEV__?: boolean };
const prev = g.__DEV__;

afterEach(() => {
  if (prev === undefined) delete g.__DEV__;
  else g.__DEV__ = prev;
});

describe('demo OTP / invite — production isolation', () => {
  it('rejects demo OTP when __DEV__ is false', () => {
    g.__DEV__ = false;
    expect(otpMatches('123456')).toBe(false);
    expect(otpMatches('000000')).toBe(false);
    expect(getDemoOtpHint()).toBeNull();
  });

  it('accepts demo OTP only when __DEV__ is true', () => {
    g.__DEV__ = true;
    expect(otpMatches('123456')).toBe(true);
    expect(otpMatches(' 123456 ')).toBe(true);
    expect(otpMatches('999999')).toBe(false);
    expect(getDemoOtpHint()).toBe('123456');
  });

  it('rejects demo invite codes when __DEV__ is false', () => {
    g.__DEV__ = false;
    expect(isDemoInviteCode('123456')).toBe(false);
    expect(isDemoInviteCode('DEMO')).toBe(false);
    expect(isDemoInviteCode('BF3BA0')).toBe(false);
  });

  it('accepts demo invite codes only when __DEV__ is true', () => {
    g.__DEV__ = true;
    expect(isDemoInviteCode('123456')).toBe(true);
    expect(isDemoInviteCode('demo')).toBe(true);
    expect(isDemoInviteCode('BF3BA0')).toBe(true);
    expect(isDemoInviteCode('HACK')).toBe(false);
  });
});
