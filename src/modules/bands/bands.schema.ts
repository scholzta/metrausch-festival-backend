import { z } from 'zod'

import { imageAddress } from '../../lib/image.ts'
import { translationsSchema } from '../../lib/translations.ts'

export const listBandsQuerySchema = z.object({
  genre: z.string().min(1).max(64).optional(),
  search: z.string().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})

export type ListBandsQuery = z.infer<typeof listBandsQuerySchema>

export const bandIdParamsSchema = z.object({
  id: z.uuid(),
})

export type BandIdParams = z.infer<typeof bandIdParamsSchema>

const optionalUrl = z
  .url('That does not look like a link')
  .max(500)
  .optional()
  .or(z.literal('').transform(() => undefined))

export const createBandSchema = z.object({
  name: z.string().min(1, 'A band needs a name').max(120).trim(),
  genre: z.string().min(1, 'A band needs a genre').max(64).trim(),
  description: z.string().max(2000).optional(),
  /// The description in the other languages.
  translations: translationsSchema({
    description: z.string().max(2000).trim(),
  }).optional(),
  imageUrl: imageAddress
    .optional()
    .or(z.literal('').transform(() => undefined)),
  spotifyUrl: optionalUrl,
  bandcampUrl: optionalUrl,
  websiteUrl: optionalUrl,
})

export type CreateBandInput = z.infer<typeof createBandSchema>

/** A change to a band. Anything left out stays as it was. */
export const updateBandSchema = createBandSchema.partial()

export type UpdateBandInput = z.infer<typeof updateBandSchema>
