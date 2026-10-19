import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { ZodError, type ZodType } from 'zod'

import { AppError } from '../lib/app-error.ts'

export interface RequestSchemas {
  body?: ZodType
  params?: ZodType
  query?: ZodType
}

export interface ValidatedData {
  body?: unknown
  params?: unknown
  query?: unknown
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      validated: ValidatedData
    }
  }
}

/**
 * Validates and coerces request input with Zod.
 *
 * Express 5 exposes `req.query` as a read-only getter, so parsed values are
 * exposed via `req.validated` instead of being written back onto the request.
 */
export function validate(schemas: RequestSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const validated: ValidatedData = {}

    try {
      if (schemas.body) {
        validated.body = schemas.body.parse(req.body)
      }
      if (schemas.params) {
        validated.params = schemas.params.parse(req.params)
      }
      if (schemas.query) {
        validated.query = schemas.query.parse(req.query)
      }
    } catch (error) {
      if (error instanceof ZodError) {
        next(
          new AppError(
            400,
            'Request validation failed',
            'VALIDATION_ERROR',
            error.issues,
          ),
        )
        return
      }
      next(error)
      return
    }

    req.validated = validated
    next()
  }
}

/** Narrowly typed access to the values produced by {@link validate}. */
export function getValidated<T extends ValidatedData>(req: Request): T {
  return req.validated as T
}
