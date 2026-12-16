import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import { env } from '../../config/env.ts'
import { hashPassword, verifyPassword } from './password.ts'
import { createSession, hashToken, toSessionUser } from './session.ts'
import type { GoogleProfile } from './google.ts'
import type { LoginInput, RegisterInput } from './auth.schema.ts'
import { createHash, randomBytes } from 'node:crypto'
import { sendEmail } from '../../lib/email/email.service.ts'
import { createVerificationEmail } from '../../lib/email/email.templates.ts'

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

    await this.sendVerificationEmail(user)
    return user
  },
    async sendVerificationEmail(user: {
    id: string
    email: string
    fullName: string
  }) {
    const token = randomBytes(32).toString('hex')
    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    // Invalidate previous verification links and store the new token.
    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.deleteMany({
        where: { userId: user.id },
      })

      await tx.emailVerificationToken.create({
        data: {
          tokenHash,
          userId: user.id,
          expiresAt,
        },
      })
    })

    const verificationUrl = new URL(
      '/auth/verify-email',
      env.FRONTEND_URL,
    )
    verificationUrl.searchParams.set('token', token)

    const email = createVerificationEmail({
      fullName: user.fullName,
      verificationUrl: verificationUrl.toString(),
    })

    await sendEmail({
      to: user.email,
      ...email,
    })
  },

  async resendVerificationEmail(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      fullName: true,
      emailVerifiedAt: true,
    },
  })

  // Don't reveal whether an account exists or is already verified.
  if (!user || user.emailVerifiedAt) {
    return
  }

  await this.sendVerificationEmail(user)
},

  async verifyEmail(token: string) {
    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    return prisma.$transaction(async (tx) => {
      const verificationToken =
        await tx.emailVerificationToken.findUnique({
          where: { tokenHash },
          include: { user: true },
        })

      if (
        !verificationToken ||
        verificationToken.expiresAt <= new Date()
      ) {
        throw new AppError(
          400,
          'Invalid or expired verification link',
          'INVALID_VERIFICATION_TOKEN',
        )
      }

      // Delete only if the token is still valid. This also prevents
      // two concurrent requests from successfully using the same token.
      const consumed = await tx.emailVerificationToken.deleteMany({
        where: {
          id: verificationToken.id,
          expiresAt: { gt: new Date() },
        },
      })

      if (consumed.count !== 1) {
        throw new AppError(
          400,
          'Invalid or expired verification link',
          'INVALID_VERIFICATION_TOKEN',
        )
      }

      return tx.user.update({
        where: { id: verificationToken.userId },
        data: {
          emailVerifiedAt:
            verificationToken.user.emailVerifiedAt ?? new Date(),
        },
      })
    })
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
if (!user.emailVerifiedAt) {
  throw new AppError(
    403,
    'Please verify your email address before logging in. Check your inbox for the verification link.',
    'EMAIL_NOT_VERIFIED',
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
