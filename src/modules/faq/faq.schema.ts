import { z } from 'zod'

import { translationsSchema } from '../../lib/translations.ts'

export const createFaqItemSchema = z.object({
  question: z.string().min(1, 'A question is needed').max(300).trim(),
  answer: z.string().min(1, 'An answer is needed').max(4000).trim(),
  isPublished: z.boolean().default(true),
  /// The question and the answer in the other languages.
  translations: translationsSchema({
    question: z.string().min(1).max(300).trim(),
    answer: z.string().min(1).max(4000).trim(),
  }).optional(),
})

export type CreateFaqItemInput = z.infer<typeof createFaqItemSchema>

export const updateFaqItemSchema = createFaqItemSchema.partial()

export type UpdateFaqItemInput = z.infer<typeof updateFaqItemSchema>

export const faqItemIdParamsSchema = z.object({
  id: z.uuid(),
})

export type FaqItemIdParams = z.infer<typeof faqItemIdParamsSchema>

/** The order the items are in, from first to last. */
export const reorderFaqSchema = z.object({
  ids: z.array(z.uuid()).min(1),
})

export type ReorderFaqInput = z.infer<typeof reorderFaqSchema>
