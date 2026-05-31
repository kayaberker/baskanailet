import { jest } from '@jest/globals';
import { createOtp, verifyOtp, canSend } from '../src/lib/otp-store.js';

describe('otp-store', () => {
  beforeEach(() => {
    // Each test may leave state; tests use different phone numbers
  });

  it('oluşturulan OTP 6 hanelidir', () => {
    const { code } = createOtp('+905551234561');
    expect(code).toMatch(/^\d{6}$/);
  });

  it('doğru kod ile verifyOtp true döner', () => {
    const { code } = createOtp('+905551234562');
    expect(verifyOtp('+905551234562', code)).toBe(true);
  });

  it('yanlış kod ile verifyOtp false döner', () => {
    createOtp('+905551234563');
    expect(verifyOtp('+905551234563', '000000')).toBe(false);
  });

  it('60 saniye içinde aynı numaraya tekrar gönderilemez', () => {
    createOtp('+905551234564');
    expect(canSend('+905551234564')).toBe(false);
  });

  it('OTP 5 yanlış denemeden sonra geçersiz olur', () => {
    const { code } = createOtp('+905559999999');
    for (let i = 0; i < 5; i++) verifyOtp('+905559999999', '000000');
    expect(verifyOtp('+905559999999', code)).toBe(false);
  });
});
