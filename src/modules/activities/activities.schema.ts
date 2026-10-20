import { z } from 'zod'

export const listActivitiesQuerySchema = z.object({
  category: z.string().min(1).max(64).optional(),
  search: z.string().min(1).max(100).optional(),
})

export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>

const optionalUrl = z
  .url('That does not look like a link')
  .max(500)
  .optional()
  .or(z.literal('').transform(() => undefined))

export const createActivitySchema = z.object({
  title: z.string().min(1, 'An activity needs a title').max(120).trim(),
  category: z.string().max(64).trim().optional(),
  description: z.string().max(2000).optional(),
  imageUrl: optionalUrl,
})

export type CreateActivityInput = z.infer<typeof createActivitySchema>
