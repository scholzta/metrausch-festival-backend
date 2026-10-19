import { z } from 'zod'

export const listActivitiesQuerySchema = z.object({
  category: z.string().min(1).max(64).optional(),
  search: z.string().min(1).max(100).optional(),
})

export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>
