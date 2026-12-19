import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/apiResponse.js';

const DUPLICATE_KEY = 11000;

// Translates known library errors into a response the client can act on.
function describeError(err) {
  if (err instanceof AppError) {
    return { status: err.statusCode, code: err.code, message: err.message, details: err.details };
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map(({ path, message }) => ({ field: path, message }));
    return { status: 400, code: 'VALIDATION_ERROR', message: 'Some fields are invalid', details };
  }
  if (err instanceof mongoose.Error.CastError) {
    return { status: 400, code: 'INVALID_ID', message: `Invalid value for ${err.path}` };
  }
  if (err.code === DUPLICATE_KEY) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'value';
    return { status: 409, code: 'DUPLICATE', message: `That ${field} is already in use` };
  }
  if (err.type === 'entity.parse.failed') {
    return { status: 400, code: 'INVALID_JSON', message: 'Request body is not valid JSON' };
  }
  if (err.type === 'entity.too.large') {
    return { status: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large' };
  }
  // Express and its parsers mark other bad requests, such as a malformed address, with a 4xx status.
  if (err.status >= 400 && err.status < 500) {
    return { status: err.status, code: 'BAD_REQUEST', message: 'The request could not be understood' };
  }
  return { status: 500, code: 'INTERNAL_ERROR', message: 'Something went wrong on our side' };
}

export function notFoundHandler(req, _res, next) {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `No route for ${req.method} ${req.path}`));
}

// Express recognises error middleware by its four parameters.
export function errorHandler(err, _req, res, next) {
  if (res.headersSent) return next(err);

  const description = describeError(err);
  // Unexpected errors are logged on the server; the client only gets a generic message.
  if (description.status >= 500) console.error(err);
  return sendError(res, description);
}
