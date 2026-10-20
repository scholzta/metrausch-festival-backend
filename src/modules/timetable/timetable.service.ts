import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import type { LocationType } from '../../generated/prisma/enums.ts'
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

  /**
   * Moves a slot to another time or place. The band or the activity it
   * holds stays as it is.
   */
  async update(
    id: string,
    input: {
      location?: LocationType
      startTime?: Date
      endTime?: Date
    },
  ) {
    const existing = await prisma.timetableSlot.findUnique({
      where: { id },
      select: { id: true, startTime: true, endTime: true, location: true },
    })

    if (!existing) {
      throw AppError.notFound('That slot is not on the timetable')
    }

    const startTime = input.startTime ?? existing.startTime
    const endTime = input.endTime ?? existing.endTime

    if (endTime.getTime() <= startTime.getTime()) {
      throw new AppError(
        400,
        'The slot must end after it starts',
        'INVALID_SLOT',
      )
    }

    const clash = await prisma.timetableSlot.findFirst({
      where: {
        id: { not: id },
        location: input.location ?? existing.location,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
      select: { id: true },
    })

    if (clash) {
      throw new AppError(
        409,
        'Something else is already in that place at that time',
        'SLOT_TAKEN',
      )
    }

    return prisma.timetableSlot.update({
      where: { id },
      data: {
        ...(input.location === undefined ? {} : { location: input.location }),
        ...(input.startTime === undefined ? {} : { startTime }),
        ...(input.endTime === undefined ? {} : { endTime }),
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
