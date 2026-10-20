import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import { AppError } from '../../lib/app-error.ts'
import type { CreateSlotInput, ListTimetableQuery } from './timetable.schema.ts'

const slotInclude = {
  band: true,
  activity: true,
} satisfies Prisma.TimetableSlotInclude

export const timetableService = {
  async create(input: CreateSlotInput) {
    if (input.bandId) {
      const band = await prisma.band.findUnique({
        where: { id: input.bandId },
        select: { id: true },
      })
      if (!band) {
        throw AppError.notFound('That band is not on the bill')
      }
    }

    if (input.activityId) {
      const activity = await prisma.activity.findUnique({
        where: { id: input.activityId },
        select: { id: true },
      })
      if (!activity) {
        throw AppError.notFound('That activity is not on the bill')
      }
    }

    return prisma.timetableSlot.create({
      data: {
        eventType: input.eventType,
        location: input.location,
        startTime: input.startTime,
        endTime: input.endTime,
        bandId: input.bandId,
        activityId: input.activityId,
      },
      include: { band: true, activity: true },
    })
  },

  async list(query: ListTimetableQuery) {
    const where: Prisma.TimetableSlotWhereInput = {
      ...(query.location ? { location: query.location } : {}),
      ...(query.from || query.to
        ? {
            startTime: {
              ...(query.from ? { gte: query.from } : {}),
              ...(query.to ? { lt: query.to } : {}),
            },
          }
        : {}),
    }

    const [items, total] = await Promise.all([
      prisma.timetableSlot.findMany({
        where,
        include: slotInclude,
        orderBy: { startTime: 'asc' },
        skip: query.offset,
        take: query.limit,
      }),
      prisma.timetableSlot.count({ where }),
    ])

    return { items, total }
  },
}
