import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import { env } from '../../config/env.ts'
import { hashPassword, verifyPassword } from './password.ts'
import { createSession, hashToken, toSessionUser } from './session.ts'
import type { GoogleProfile } from './google.ts'
import type { LoginInput, RegisterInput } from './auth.schema.ts'

export const GOOGLE_PROVIDER = 'google'

export const authService = {
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
    })

    if (existing) {
      throw new AppError(
        409,
        'An account with that email already exists',
        'EMAIL_TAKEN',
      )
    }

    const user = await prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash: await hashPassword(input.password),
      },
    })

    return user
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    })

    // The same error whether the email is unknown or the password is wrong,
    // so the response cannot be used to find out who has an account.
    if (!user?.passwordHash) {
      throw new AppError(
        401,
        'That email and password do not match',
        'INVALID_CREDENTIALS',
      )
    }

    if (!(await verifyPassword(input.password, user.passwordHash))) {
      throw new AppError(
        401,
        'That email and password do not match',
        'INVALID_CREDENTIALS',
      )
    }

    return user
  },

  /**
   * Signs in a Google account, linking it to an existing user with the
   * same email the first time, and creating an account if there is none.
   */
  async loginWithGoogle(profile: GoogleProfile) {
    const account = await prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: GOOGLE_PROVIDER,
          providerAccountId: profile.sub,
        },
      },
      include: { user: true },
    })

    if (account) {
      return account.user
    }

    const byEmail = await prisma.user.findUnique({
      where: { email: profile.email },
    })

    if (byEmail) {
      await prisma.account.create({
        data: {
          provider: GOOGLE_PROVIDER,
          providerAccountId: profile.sub,
          userId: byEmail.id,
        },
      })
      return byEmail
    }

    return prisma.user.create({
      data: {
        email: profile.email,
        fullName: profile.name,
        // No password: this account signs in with Google only.
        passwordHash: null,
        accounts: {
          create: {
            provider: GOOGLE_PROVIDER,
            providerAccountId: profile.sub,
          },
        },
      },
    })
  },

  async startSession(
    userId: string,
    meta: { userAgent?: string | undefined; ipAddress?: string | undefined },
  ) {
    const { token } = await createSession(userId, meta)
    return token
  },

  async endSession(token: string) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => {})
  },
}

/** The URL the browser is sent back to after a Google sign-in. */
export function frontendRedirect(token: string): string {
  const url = new URL('/auth/callback', env.FRONTEND_URL)
  url.searchParams.set('token', token)
  return url.toString()
}

export { toSessionUser }
