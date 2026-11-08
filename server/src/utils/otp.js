import crypto from 'crypto';
import { env } from '../config/env.js';

export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_RESENDS = 5;

export const generateOtp = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

/** HMAC bound to the email, so a stolen hash cannot be replayed for another account. */
export const hashOtp = (otp, context) =>
  crypto.createHmac('sha256', env.OTP_HMAC_SECRET).update(`${context}:${otp}`).digest('hex');

export const verifyOtpHash = (otp, context, storedHash) => {
  const a = Buffer.from(hashOtp(otp, context), 'hex');
  const b = Buffer.from(String(storedHash), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
