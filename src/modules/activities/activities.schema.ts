import { z } from 'zod'

import { imageAddress } from '../../lib/image.ts'

export const listActivitiesQuerySchema = z.object({
  category: z.string().min(1).max(64).optional(),
  search: z.string().min(1).max(100).optional(),
})

export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>

export const createActivitySchema = z.object({
  title: z.string().min(1, 'An activity needs a title').max(120).trim(),
  category: z.string().max(64).trim().optional(),
  description: z.string().max(2000).optional(),
  imageUrl: imageAddress
    .optional()
    .or(z.literal('').transform(() => undefined)),
})

export type CreateActivityInput = z.infer<typeof createActivitySchema>
