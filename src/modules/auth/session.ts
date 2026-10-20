import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

import { prisma } from '../../db/prisma.ts'
import { env } from '../../config/env.ts'
import type { Session, User } from '../../generated/prisma/client.ts'

export type SessionUser = Pick<
  User,
  'id' | 'email' | 'fullName' | 'role' | 'createdAt'
>

/** The user shape the API returns, without anything sensitive in it. */
export function toSessionUser(user: User): SessionUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    createdAt: user.createdAt,
  }
}

/**
 * A fresh session token. The plain token goes to the client; only its hash
 * is kept, so a copy of the database is not a set of valid sessions.
 */
export function createSession(
  userId: string,
  meta: { userAgent?: string | undefined; ipAddress?: string | undefined } = {},
) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(
    Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  )

  return prisma.session
    .create({
      data: {
        userId,
        tokenHash: hashToken(token),
        expiresAt,
        userAgent: meta.userAgent?.slice(0, 255),
        ipAddress: meta.ipAddress?.slice(0, 64),
      },
    })
    .then((session: Session) => ({ token, session }))
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/** Resolves a token to its session and user, or null if it is not valid. */
export async function resolveSession(
  token: string,
): Promise<{ session: Session; user: User } | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  })

  if (!session) return null

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {})
    return null
  }

  return { session, user: session.user }
}

/** Compares two strings without leaking their contents through timing. */
export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a)
  const bufferB = Buffer.from(b)

  if (bufferA.length !== bufferB.length) return false

  return timingSafeEqual(bufferA, bufferB)
}
