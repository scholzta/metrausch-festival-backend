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

export const createSlotSchema = z
  .object({
    eventType: z.enum(['BAND', 'ACTIVITY']),
    location: z.enum(LocationType),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
    bandId: z.uuid().optional(),
    activityId: z.uuid().optional(),
  })
  .refine((slot) => slot.endTime.getTime() > slot.startTime.getTime(), {
    message: 'The end time must be after the start time',
    path: ['endTime'],
  })
  .refine(
    (slot) =>
      slot.eventType === 'BAND'
        ? Boolean(slot.bandId) && !slot.activityId
        : Boolean(slot.activityId) && !slot.bandId,
    {
      message:
        'A band slot needs a band, and an activity slot needs an activity',
      path: ['bandId'],
    },
  )

export type CreateSlotInput = z.infer<typeof createSlotSchema>
