import { AppError } from '../utils/AppError.js';

// Usage: validate({ params: schema, body: schema }).
// Controllers read req.validated, so they only ever see checked and cleaned values.
export function validate(schemas) {
  return (req, _res, next) => {
    const validated = {};
    const details = [];

    for (const [source, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[source] ?? {});
      if (result.success) {
        validated[source] = result.data;
      } else {
        for (const { path, message } of result.error.issues) {
          details.push({ field: path.join('.') || source, message });
        }
      }
    }

    if (details.length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid', details);
    }
    req.validated = validated;
    next();
  };
}
