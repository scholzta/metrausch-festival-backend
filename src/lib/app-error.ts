/**
 * Application-level error with an HTTP status code.
 *
 * Throw these from services/routes when the failure is expected and should be
 * reported to the client. Everything else bubbles up to the error handler as
 * an internal error.
 */
export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details: unknown

  constructor(
    statusCode: number,
    message: string,
    code = 'INTERNAL_ERROR',
    details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }

  static notFound(message = 'Resource not found'): AppError {
    return new AppError(404, message, 'NOT_FOUND')
  }

  static badRequest(message: string, details?: unknown): AppError {
    return new AppError(400, message, 'BAD_REQUEST', details)
  }
}
