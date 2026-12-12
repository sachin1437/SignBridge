import { isProd } from '../config/env.js';

export const notFound = (req, res) =>
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, _next) => {
  let status = err.status || 500;
  let code = err.code || 'SERVER_ERROR';
  let message = err.isOperational ? err.message : 'Something went wrong. Please try again.';

  if (err.name === 'ValidationError') { status = 400; code = 'VALIDATION_ERROR'; message = 'Some details are not valid.'; }
  else if (err.name === 'CastError') { status = 400; code = 'VALIDATION_ERROR'; message = 'Invalid identifier.'; }
  else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    code = field === 'email' ? 'EMAIL_TAKEN' : field === 'username' ? 'USERNAME_TAKEN' : 'DUPLICATE';
    message = field === 'email' ? 'An account with this email already exists.'
      : field === 'username' ? 'This username is already taken.' : 'This already exists.';
  } else if (err.code === 'LIMIT_FILE_SIZE') { status = 400; code = 'FILE_TOO_LARGE'; message = 'Image must be 2 MB or smaller.'; }
  else if (err.type === 'entity.too.large') { status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'Request is too large.'; }

  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false, code, message,
    ...(err.details ? { errors: err.details } : {}),
    ...(!isProd && status >= 500 ? { stack: err.stack } : {}),
  });
};
