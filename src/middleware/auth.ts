import type { NextFunction, Request, RequestHandler, Response } from 'express'

import { prisma } from '../db/prisma.ts'
import { AppError } from '../lib/app-error.ts'
import { resolveSession } from '../modules/auth/session.ts'
import type { Role } from '../generated/prisma/enums.ts'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  role: Role
  sessionId: string
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}

/** Pulls the bearer token out of the Authorization header. */
export function bearerToken(req: Request): string | null {
  const header = req.get('authorization')

  if (!header) return null

  const [scheme, token] = header.split(' ')

  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null

  return token.trim()
}

/**
 * Signs the request in if a valid session token is present. Never fails —
 * use `requireAuth` when a session is mandatory.
 */
export const attachUser: RequestHandler = async (req, _res, next) => {
  const token = bearerToken(req)

  if (!token) {
    next()
    return
  }

  try {
    const resolved = await resolveSession(token)

    if (resolved) {
      req.user = {
        id: resolved.user.id,
        email: resolved.user.email,
        fullName: resolved.user.fullName,
        role: resolved.user.role,
        sessionId: resolved.session.id,
      }
    }

    next()
  } catch (error) {
    next(error)
  }
}

/** Rejects the request unless a valid session is present. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(
      new AppError(
        401,
        'You need to be signed in to do that',
        'UNAUTHENTICATED',
      ),
    )
    return
  }

  next()
}

/**
 * Rejects the request unless the signed-in user holds one of the given
 * roles. Requires `requireAuth` to have run first.
 */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      next(
        new AppError(
          401,
          'You need to be signed in to do that',
          'UNAUTHENTICATED',
        ),
      )
      return
    }

    if (!roles.includes(req.user.role)) {
      next(new AppError(403, 'That is not your place', 'FORBIDDEN'))
      return
    }

    next()
  }
}

/** Removes expired sessions. Cheap enough to run on a timer. */
export async function pruneExpiredSessions(): Promise<number> {
  const { count } = await prisma.session.deleteMany({
    where: { expiresAt: { lte: new Date() } },
  })
  return count
}
