import { BadRequestError } from '../errors/AppError.js';

export function validate({ body, params, query } = {}) {
  if (!body && !params && !query) {
    throw new Error('validate() requires an object with at least one of: body, params, query');
  }
  return (req, _res, next) => {
    const issues = [];

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        issues.push(...result.error.issues.map((i) => ({ location: 'body', path: i.path.join('.'), message: i.message })));
      } else {
        req.body = result.data;
      }
    }

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        issues.push(...result.error.issues.map((i) => ({ location: 'params', path: i.path.join('.'), message: i.message })));
      } else {
        req.params = result.data;
      }
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        issues.push(...result.error.issues.map((i) => ({ location: 'query', path: i.path.join('.'), message: i.message })));
      } else {
        req.query = result.data;
      }
    }

    if (issues.length > 0) {
      return next(new BadRequestError('Validation failed', issues));
    }

    return next();
  };
}
