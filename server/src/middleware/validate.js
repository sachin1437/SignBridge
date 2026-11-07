import { AppError } from '../utils/AppError.js';

/** validate({ body, query, params }) with zod schemas. Parsed values replace the originals. */
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['body', 'query', 'params']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key]);
    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) errors[issue.path.join('.') || '_'] ??= issue.message;
      return next(new AppError(400, Object.values(errors)[0], 'VALIDATION_ERROR', errors));
    }
    if (key === 'query') Object.defineProperty(req, 'query', { value: result.data, writable: true });
    else req[key] = result.data;
  }
  next();
};
