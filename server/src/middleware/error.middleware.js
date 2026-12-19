export class AppError extends Error {
  /**
   * Custom operational error for predictable HTTP API responses.
   * @param {number} statusCode
   * @param {string} code
   * @param {string} message
   * @param {unknown} [details]
   */
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

/**
 * Wraps async route handlers so rejected promises reach Express errorHandler.
 * @param {Function} fn
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Fallback handler for unmatched routes.
 */
export function notFoundHandler(req, res, next) {
  next(
    new AppError(
      404,
      'ROUTE_NOT_FOUND',
      `Route ${req.method} ${req.originalUrl} does not exist.`
    )
  );
}

/**
 * Centralized Express error middleware.
 */
export function errorHandler(err, req, res, _next) {
  // Handle malformed JSON request bodies from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains malformed JSON.'
      }
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');

  // Never leak stack traces or internal secrets in production
  const isProd = process.env.NODE_ENV === 'production';
  const message =
    statusCode >= 500 && isProd && !err.isOperational
      ? 'An unexpected internal error occurred.'
      : err.message || 'An unexpected error occurred.';

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} ->`, err.message);
  }

  const payload = {
    success: false,
    error: {
      code,
      message
    }
  };

  if (err.details !== undefined) {
    payload.error.details = err.details;
  }

  return res.status(statusCode).json(payload);
}
