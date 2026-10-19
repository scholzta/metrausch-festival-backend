import { z } from 'zod'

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
