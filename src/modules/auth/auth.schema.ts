import { z } from 'zod'

export const registerSchema = z.object({
  email: z
    .email()
    .max(255)
    .transform((value) => value.toLowerCase().trim()),
  password: z
    .string()
    .min(10, 'Use at least 10 characters')
    .max(200, 'That password is unreasonably long'),
  fullName: z.string().min(1).max(120).trim(),
})

export type RegisterInput = z.infer<typeof registerSchema>

export const loginSchema = z.object({
  email: z
    .email()
    .max(255)
    .transform((value) => value.toLowerCase().trim()),
  password: z.string().min(1).max(200),
})

export type LoginInput = z.infer<typeof loginSchema>

export const userIdParamsSchema = z.object({
  id: z.uuid(),
})

export type UserIdParams = z.infer<typeof userIdParamsSchema>

export const updateRoleSchema = z.object({
  role: z.enum(['USER', 'MODERATOR', 'ADMIN']),
})

export type UpdateRoleInput = z.infer<typeof updateRoleSchema>

export const verifyEmailSchema = z.object({
  token: z.string().length(64).regex(/^[a-f0-9]+$/i),
})

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>

export const resendVerificationSchema = z.object({
  email: z
    .email()
    .max(255)
    .transform((value) => value.toLowerCase().trim()),
})

export type ResendVerificationInput = z.infer<
  typeof resendVerificationSchema
>
