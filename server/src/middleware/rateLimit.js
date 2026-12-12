import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs, limit, standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (_req, res) =>
      res.status(429).json({ success: false, code: 'RATE_LIMITED', message }),
  });

export const apiLimiter = make(15 * 60 * 1000, 600, 'Too many requests. Please slow down.');
export const authLimiter = make(15 * 60 * 1000, 30, 'Too many attempts. Try again in a few minutes.');
export const otpLimiter = make(15 * 60 * 1000, 20, 'Too many code attempts. Try again in a few minutes.');
