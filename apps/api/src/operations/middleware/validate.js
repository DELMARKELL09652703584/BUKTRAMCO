/**
 * Zod request validation middleware.
 * Strips unknown keys by default (preventing mass-assignment) and returns structured 400 errors.
 */
export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const issues = parsed.error.issues.map(issue => ({
        path: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return res.status(400).json({
        error: issues[0]?.message || 'Invalid request payload.',
        details: issues,
      });
    }
    req.body = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.query ?? {});
    if (!parsed.success) {
      const issues = parsed.error.issues.map(issue => ({
        path: issue.path.join('.') || 'query',
        message: issue.message,
      }));
      return res.status(400).json({
        error: issues[0]?.message || 'Invalid query parameters.',
        details: issues,
      });
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}
