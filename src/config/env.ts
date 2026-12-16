import 'dotenv/config'

import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  HOST: z.string().min(1).default('0.0.0.0'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  TRUST_PROXY: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  // ── Authentication ────────────────────────────────────────────────────────
  /** How long a session lasts, in days. */
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),
  /** Where the browser is sent back to after signing in. */
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  /** Google sign-in. Leave empty to hide the Google button. */
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z
    .string()
    .url()
    .default('http://localhost:3000/api/auth/google/callback'),
  /** Where uploaded images are kept, relative to the working directory. */
  UPLOADS_DIR: z.string().default('uploads'),

  /** The age a guest must be for the festival. */
  MINIMUM_AGE: z.coerce.number().int().min(0).max(99).default(18),

    /** SMTP settings for outgoing emails. */
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().email().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),

  BANK_ACCOUNT_HOLDER: z.string().min(1),
  BANK_NAME: z.string().min(1),
  BANK_IBAN: z.string().min(1),
  BANK_BIC: z.string().min(1),
  PAYMENT_DEADLINE_DAYS: z.coerce.number().int().positive().default(14),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('Invalid environment variables:')
  console.error(z.prettifyError(parsed.error))
  process.exit(1)
}

export const env = {
  ...parsed.data,
  /** Allowed browser origins for CORS. */
  corsOrigins: parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const

export type Env = typeof env
