import type { ErrorRequestHandler, RequestHandler } from 'express'
import { Prisma } from '../generated/prisma/client.ts'
import { AppError } from '../lib/app-error.ts'
import { env } from '../config/env.ts'

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(
    new AppError(
      404,
      `Route ${req.method} ${req.originalUrl} not found`,
      'ROUTE_NOT_FOUND',
    ),
  )
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    req.log.warn({ err, code: err.code }, 'Request failed')
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details === undefined ? {} : { details: err.details }),
      },
    })
    return
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      req.log.warn({ err }, 'Unique constraint violated')
      res.status(409).json({
        error: {
          code: 'CONFLICT',
          message: 'Resource already exists',
        },
      })
      return
    }

    if (err.code === 'P2025') {
      res.status(404).json({
        error: {
          code: 'NOT_FOUND',
          message: 'Resource not found',
        },
      })
      return
    }
  }

  req.log.error({ err }, 'Unhandled error')
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message:
        env.NODE_ENV === 'production'
          ? 'Internal server error'
          : err instanceof Error
            ? err.message
            : 'Internal server error',
    },
  })
}
