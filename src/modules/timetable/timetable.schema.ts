import { z } from 'zod'

import { LocationType } from '../../generated/prisma/enums.ts'

export const listTimetableQuerySchema = z
  .object({
    location: z.enum(LocationType).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(200),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    (query) =>
      !query.from || !query.to || query.from.getTime() <= query.to.getTime(),
    {
      message: '"from" must be before "to"',
      path: ['from'],
    },
  )

export type ListTimetableQuery = z.infer<typeof listTimetableQuerySchema>
