import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { PendingRegistration } from '../models/PendingRegistration.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { AppError } from '../utils/AppError.js';
import {
  generateOtp, hashOtp, verifyOtpHash, OTP_TTL_MS, OTP_MAX_ATTEMPTS, OTP_RESEND_COOLDOWN_MS, OTP_MAX_RESENDS,
} from '../utils/otp.js';
import { generateRefreshToken, hashToken, signAccessToken, setAuthCookies } from '../utils/tokens.js';
import { sendOtpEmail, sendResetEmail, queueWelcomeEmail } from './emailService.js';
import { notify } from './notificationService.js';

const BCRYPT_ROUNDS = 12;
const PENDING_TTL_MS = 30 * 60 * 1000;
// Used to equalise timing when the account does not exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

const cooldownError = (until) =>
  new AppError(429, `Please wait ${Math.max(1, Math.ceil((until - Date.now()) / 1000))} seconds before requesting another code.`, 'OTP_COOLDOWN');

// ---------------- registration ----------------
export async function startRegistration({ name, username, email, password }) {
  const [emailTaken, usernameTaken, usernameHeld] = await Promise.all([
    User.exists({ email }),
    User.exists({ username }),
    PendingRegistration.exists({ username, email: { $ne: email } }),
  ]);
  if (emailTaken) throw new AppError(409, 'An account with this email already exists.', 'EMAIL_TAKEN');
  if (usernameTaken || usernameHeld) throw new AppError(409, 'This username is already taken.', 'USERNAME_TAKEN');

  const existing = await PendingRegistration.findOne({ email });
  if (existing && existing.resendAvailableAt > new Date()) throw cooldownError(existing.resendAvailableAt);

  const otp = generateOtp();
  const now = Date.now();
  const resendAvailableAt = new Date(now + OTP_RESEND_COOLDOWN_MS);
  await PendingRegistration.findOneAndUpdate(
    { email },
    {
      name, username, email,
      hashedPassword: await bcrypt.hash(password, BCRYPT_ROUNDS),
      hashedOtp: hashOtp(otp, email),
      otpExpiresAt: new Date(now + OTP_TTL_MS),
      attempts: 0, resendCount: 0, resendAvailableAt,
      expiresAt: new Date(now + PENDING_TTL_MS),
    },
    { upsert: true, setDefaultsOnInsert: true }
  );
  await sendOtpEmail({ to: email, name, otp });
  return { email, resendAvailableAt };
}

export async function resendRegistrationOtp({ email }) {
  const pending = await PendingRegistration.findOne({ email });
  if (!pending) throw new AppError(404, 'Your sign-up session expired. Please register again.', 'NO_PENDING');
  if (pending.resendAvailableAt > new Date()) throw cooldownError(pending.resendAvailableAt);
  if (pending.resendCount >= OTP_MAX_RESENDS) throw new AppError(429, 'Too many codes requested. Please register again later.', 'OTP_RESEND_LIMIT');

  const otp = generateOtp();
  pending.hashedOtp = hashOtp(otp, email);
  pending.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS);
  pending.attempts = 0;
  pending.resendCount += 1;
  pending.resendAvailableAt = new Date(Date.now() + OTP_RESEND_COOLDOWN_MS);
  await pending.save();
  await sendOtpEmail({ to: email, name: pending.name, otp });
  return { email, resendAvailableAt: pending.resendAvailableAt };
}

export async function completeRegistration({ email, otp }) {
  const pending = await PendingRegistration.findOne({ email });
  if (!pending) throw new AppError(404, 'Your sign-up session expired. Please register again.', 'NO_PENDING');
  if (pending.otpExpiresAt < new Date()) throw new AppError(400, 'This code has expired. Request a new one.', 'OTP_EXPIRED');
  if (pending.attempts >= OTP_MAX_ATTEMPTS) throw new AppError(429, 'Too many wrong codes. Request a new code.', 'OTP_ATTEMPTS');

  if (!verifyOtpHash(otp, email, pending.hashedOtp)) {
    const updated = await PendingRegistration.findOneAndUpdate({ _id: pending._id }, { $inc: { attempts: 1 } }, { new: true });
    const left = Math.max(0, OTP_MAX_ATTEMPTS - (updated?.attempts ?? OTP_MAX_ATTEMPTS));
    throw new AppError(400, left > 0 ? `That code is not correct. ${left} attempt${left === 1 ? '' : 's'} left.` : 'Too many wrong codes. Request a new code.', 'INVALID_OTP');
  }

  // Atomic claim: only one concurrent request can consume the OTP, so it cannot be reused.
  const claimed = await PendingRegistration.findOneAndDelete({ _id: pending._id, hashedOtp: pending.hashedOtp });
  if (!claimed) throw new AppError(409, 'This code was already used.', 'OTP_USED');

  let user;
  try {
    user = await User.create({ name: claimed.name, username: claimed.username, email: claimed.email, password: claimed.hashedPassword });
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'That username or email was just taken. Please register again.', 'DUPLICATE');
    throw err;
  }
  queueWelcomeEmail(user); // fire-and-forget: a mail failure never undoes the account
  return user;
}

// ---------------- sessions ----------------
export async function createSession(res, user, req, family = crypto.randomUUID()) {
  const refresh = generateRefreshToken();
  await RefreshToken.create({
    user: user._id, tokenHash: hashToken(refresh), family,
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000),
    userAgent: req.get('user-agent')?.slice(0, 300),
  });
  setAuthCookies(res, signAccessToken(user), refresh);
}

export async function login({ identifier, password }) {
  const user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] }).select('+password');
  const ok = await bcrypt.compare(password, user?.password ?? DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, 'Incorrect email/username or password.', 'INVALID_CREDENTIALS');
  return user;
}

export async function rotateRefreshToken(rawToken, res, req) {
  if (!rawToken) throw new AppError(401, 'Please sign in to continue.', 'UNAUTHENTICATED');
  const stored = await RefreshToken.findOne({ tokenHash: hashToken(rawToken) });
  if (!stored || stored.expiresAt < new Date()) throw new AppError(401, 'Your session expired. Please sign in again.', 'UNAUTHENTICATED');
  if (stored.revokedAt) {
    // A rotated token was presented again: assume theft and revoke the whole family.
    await RefreshToken.updateMany({ family: stored.family, revokedAt: { $exists: false } }, { revokedAt: new Date() });
    throw new AppError(401, 'Your session is no longer valid. Please sign in again.', 'UNAUTHENTICATED');
  }
  const claimed = await RefreshToken.findOneAndUpdate({ _id: stored._id, revokedAt: { $exists: false } }, { revokedAt: new Date() });
  if (!claimed) throw new AppError(401, 'Please sign in again.', 'UNAUTHENTICATED');
  const user = await User.findById(stored.user);
  if (!user) throw new AppError(401, 'Please sign in again.', 'UNAUTHENTICATED');
  await createSession(res, user, req, stored.family);
  return user;
}

export async function revokeRefreshToken(rawToken) {
  if (!rawToken) return;
  await RefreshToken.updateOne({ tokenHash: hashToken(rawToken), revokedAt: { $exists: false } }, { revokedAt: new Date() });
}

export const revokeAllSessions = async (userId) => {
  await RefreshToken.updateMany({ user: userId, revokedAt: { $exists: false } }, { revokedAt: new Date() });
};

// ---------------- password reset ----------------
export async function requestPasswordReset({ email }) {
  const user = await User.findOne({ email });
  if (!user) return; // same response either way: never reveal whether an email exists
  const existing = await PasswordReset.findOne({ email });
  if (existing && existing.resendAvailableAt > new Date()) return;
  const otp = generateOtp();
  const now = Date.now();
  await PasswordReset.findOneAndUpdate(
    { email },
    { email, hashedOtp: hashOtp(otp, `reset:${email}`), otpExpiresAt: new Date(now + OTP_TTL_MS), attempts: 0,
      resendAvailableAt: new Date(now + OTP_RESEND_COOLDOWN_MS), expiresAt: new Date(now + OTP_TTL_MS) },
    { upsert: true, setDefaultsOnInsert: true }
  );
  await sendResetEmail({ to: email, name: user.name, otp });
}

export async function resetPassword({ email, otp, newPassword }) {
  const invalid = new AppError(400, 'That code is not valid or has expired.', 'INVALID_OTP');
  const reset = await PasswordReset.findOne({ email });
  if (!reset || reset.otpExpiresAt < new Date() || reset.attempts >= OTP_MAX_ATTEMPTS) throw invalid;
  if (!verifyOtpHash(otp, `reset:${email}`, reset.hashedOtp)) {
    await PasswordReset.updateOne({ _id: reset._id }, { $inc: { attempts: 1 } });
    throw invalid;
  }
  const claimed = await PasswordReset.findOneAndDelete({ _id: reset._id, hashedOtp: reset.hashedOtp });
  if (!claimed) throw invalid;
  const user = await User.findOneAndUpdate(
    { email },
    { password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS), $inc: { tokenVersion: 1 } }
  );
  if (!user) throw invalid;
  await revokeAllSessions(user._id);
  await notify({ recipient: user._id, type: 'account_activity', message: 'Your password was reset. If this was not you, reset it again now.' });
}

export async function changePassword(user, { currentPassword, newPassword }) {
  const full = await User.findById(user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, full.password))) throw new AppError(400, 'Your current password is not correct.', 'INVALID_CREDENTIALS');
  full.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  full.tokenVersion += 1; // signs out every other session and open socket tokens
  await full.save();
  await revokeAllSessions(full._id);
  await notify({ recipient: full._id, type: 'account_activity', message: 'Your password was changed.' });
  return full;
}
