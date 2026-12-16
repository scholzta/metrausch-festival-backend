import { randomBytes } from 'node:crypto'

import { Router } from 'express'

import { env } from '../../config/env.ts'
import { logger } from '../../config/logger.ts'
import { AppError } from '../../lib/app-error.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { bearerToken, requireAuth } from '../../middleware/auth.ts'
import { authService, frontendRedirect } from './auth.service.ts'
import {
  googleAuthorizeUrl,
  fetchGoogleProfile,
  isGoogleConfigured,
} from './google.ts'
import { toSessionUser } from './session.ts'
import {
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  verifyEmailSchema,
  type LoginInput,
  type RegisterInput,
  type ResendVerificationInput,
  type VerifyEmailInput,
} from './auth.schema.ts'

export const authRouter = Router()

/** Where the request came from, for the session record. */
function requestMeta(req: Parameters<typeof bearerToken>[0]) {
  return {
    userAgent: req.get('user-agent') ?? undefined,
    ipAddress: req.ip,
  }
}

authRouter.post(
  '/register',
  validate({ body: registerSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: RegisterInput }>(req)

    const user = await authService.register(body)

    res.status(201).json({
      data: {
        user: toSessionUser(user),
        message: 'Registration successful. Please check your email to verify your account.',
      },
    })
  },
)

authRouter.post(
  '/verify-email',
  validate({ body: verifyEmailSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: VerifyEmailInput }>(req)

    await authService.verifyEmail(body.token)

    res.json({
      data: {
        message: 'Your email address has been verified. You can now log in.',
      },
    })
  },
)

authRouter.post(
  '/resend-verification',
  validate({ body: resendVerificationSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: ResendVerificationInput }>(req)

    await authService.resendVerificationEmail(body.email)

    res.json({
      data: {
        message:
          'If an unverified account exists for that email, a verification link has been sent.',
      },
    })
  },
)

authRouter.post('/login', validate({ body: loginSchema }), async (req, res) => {
  const { body } = getValidated<{ body: LoginInput }>(req)

  const user = await authService.login(body)
  const token = await authService.startSession(user.id, requestMeta(req))

  res.json({ data: { user: toSessionUser(user), token } })
})

authRouter.post('/logout', async (req, res) => {
  const token = bearerToken(req)

  if (token) {
    await authService.endSession(token)
  }

  res.json({ data: { ok: true } })
})

authRouter.get('/me', requireAuth, (req, res) => {
  // The session id is for the server's own bookkeeping, not the client's.
  const { sessionId: _sessionId, ...user } = req.user as NonNullable<
    typeof req.user
  >
  res.json({ data: user })
})

/**
 * Starts a Google sign-in. The `state` is a random value that comes back
 * with the callback, where it is checked against the one we sent.
 */
authRouter.get('/google', (_req, res) => {
  if (!isGoogleConfigured()) {
    throw new AppError(
      501,
      'Google sign-in is not configured on this server',
      'GOOGLE_NOT_CONFIGURED',
    )
  }

  const state = randomBytes(16).toString('base64url')
  res.cookie('google_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 10 * 60 * 1000,
    path: '/api/auth/google',
  })

  res.redirect(googleAuthorizeUrl(state))
})

authRouter.get('/google/callback', async (req, res) => {
  const code = typeof req.query.code === 'string' ? req.query.code : null
  const state = typeof req.query.state === 'string' ? req.query.state : null
  const expectedState = req.cookies?.google_state

  res.clearCookie('google_state', { path: '/api/auth/google' })

  if (!code || !state || !expectedState || state !== expectedState) {
    logger.warn('Google sign-in rejected: state did not match')
    res.redirect(new URL('/login?error=google', env.FRONTEND_URL).toString())
    return
  }

  try {
    const profile = await fetchGoogleProfile(code)
    const user = await authService.loginWithGoogle(profile)
    const token = await authService.startSession(user.id, requestMeta(req))

    res.redirect(frontendRedirect(token))
  } catch (error) {
    logger.error({ error }, 'Google sign-in failed')
    res.redirect(
      new URL('/login?error=google_failed', env.FRONTEND_URL).toString(),
    )
  }
})

/** Tells the frontend whether the Google button should be shown. */
authRouter.get('/providers', (_req, res) => {
  res.json({ data: { google: isGoogleConfigured() } })
})
