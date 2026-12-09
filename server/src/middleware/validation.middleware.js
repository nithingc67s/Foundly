import { AppError } from '../utils/AppError.js';

export function validateBody(schema) {
  return function bodyValidator(req, _res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validation failed for request body', 400, 'VALIDATION_ERROR', details));
    }
    req.validatedBody = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return function queryValidator(req, _res, next) {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new AppError('Validation failed for query parameters', 400, 'VALIDATION_ERROR', details));
    }
    req.validatedQuery = result.data;
    return next();
  };
}
