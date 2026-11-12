import { asyncHandler } from '../utils/asyncHandler.js';
import * as auth from '../services/authService.js';
import { privateUser } from '../utils/serialize.js';
import { clearAuthCookies, REFRESH_COOKIE } from '../utils/tokens.js';

export const register = asyncHandler(async (req, res) => {
  const { resendAvailableAt, email } = await auth.startRegistration(req.body);
  res.status(202).json({ success: true, message: 'We sent a 6-digit code to your email.', email, resendAvailableAt });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const { resendAvailableAt } = await auth.resendRegistrationOtp(req.body);
  res.json({ success: true, message: 'A new code is on its way.', resendAvailableAt });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const user = await auth.completeRegistration(req.body);
  await auth.createSession(res, user, req);
  res.status(201).json({ success: true, user: privateUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const user = await auth.login(req.body);
  await auth.createSession(res, user, req);
  res.json({ success: true, user: privateUser(user) });
});

export const refresh = asyncHandler(async (req, res) => {
  const user = await auth.rotateRefreshToken(req.cookies?.[REFRESH_COOKIE], res, req);
  res.json({ success: true, user: privateUser(user) });
});

export const logout = asyncHandler(async (req, res) => {
  await auth.revokeRefreshToken(req.cookies?.[REFRESH_COOKIE]);
  clearAuthCookies(res);
  res.json({ success: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await auth.requestPasswordReset(req.body);
  res.json({ success: true, message: 'If an account exists for that email, we sent a reset code.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await auth.resetPassword(req.body);
  clearAuthCookies(res);
  res.json({ success: true, message: 'Password updated. You can sign in now.' });
});

export const me = asyncHandler(async (req, res) => res.json({ success: true, user: privateUser(req.user) }));
