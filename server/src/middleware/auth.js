import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { ACCESS_COOKIE, verifyAccessToken } from '../utils/tokens.js';

/** Loads the user for a verified access token; shared by REST and Socket.IO. */
export async function authenticateToken(token) {
  if (!token) throw new AppError(401, 'Please sign in to continue.', 'UNAUTHENTICATED');
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    throw new AppError(401, expired ? 'Your session expired.' : 'Invalid session.', expired ? 'TOKEN_EXPIRED' : 'UNAUTHENTICATED');
  }
  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tv) {
    throw new AppError(401, 'Your session is no longer valid. Please sign in again.', 'UNAUTHENTICATED');
  }
  return user;
}

export const requireAuth = async (req, _res, next) => {
  try {
    req.user = await authenticateToken(req.cookies?.[ACCESS_COOKIE]);
    next();
  } catch (err) {
    next(err);
  }
};
