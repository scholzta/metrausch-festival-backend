import { z } from 'zod'

import { imageAddress } from '../../lib/image.ts'
import { translationsSchema } from '../../lib/translations.ts'

/** A size or a colour, as one of the offered options. */
const option = z
  .string()
  .min(1)
  .max(40)
  .trim()
  .transform((value) => value.trim())

export const createMerchSchema = z.object({
  name: z.string().min(1, 'The item needs a name').max(120).trim(),
  description: z.string().max(2000).optional(),
  /// The description in the other languages.
  translations: translationsSchema({
    description: z.string().max(2000).trim(),
  }).optional(),
  priceCents: z.coerce
    .number()
    .int('The price must be whole cents')
    .min(0, 'The price cannot be negative')
    .max(1_000_000),
  imageUrl: imageAddress
    .optional()
    .or(z.literal('').transform(() => undefined)),
  availableSizes: z.array(option).max(20).default([]),
  availableColors: z.array(option).max(20).default([]),
  isActive: z.boolean().default(true),
})

export type CreateMerchInput = z.infer<typeof createMerchSchema>

export const updateMerchSchema = createMerchSchema.partial()

export type UpdateMerchInput = z.infer<typeof updateMerchSchema>

export const merchIdParamsSchema = z.object({
  id: z.uuid(),
})

export type MerchIdParams = z.infer<typeof merchIdParamsSchema>
