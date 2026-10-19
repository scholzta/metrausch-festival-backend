import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import type { ListTimetableQuery } from './timetable.schema.ts'

const slotInclude = {
  band: true,
  activity: true,
} satisfies Prisma.TimetableSlotInclude

export const timetableService = {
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
