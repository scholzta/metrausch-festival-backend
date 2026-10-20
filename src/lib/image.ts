import { z } from 'zod'

/**
 * An image address: either a link to somewhere else, or the path of a file
 * that was uploaded to this server.
 */
export const imageAddress = z
  .string()
  .max(500)
  .refine(
    (value) => {
      if (value.startsWith('/uploads/')) return true
      try {
        new URL(value)
        return true
      } catch {
        return false
      }
    },
    {
      message: 'That does not look like an image address',
    },
  )

/** An optional link to somewhere else on the web. */
export const optionalUrl = z
  .url('That does not look like a link')
  .max(500)
  .optional()
  .or(z.literal('').transform(() => undefined))
