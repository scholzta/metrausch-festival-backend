import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import { AppError } from '../../lib/app-error.ts'
import type {
  CreateActivityInput,
  ListActivitiesQuery,
  UpdateActivityInput,
} from './activities.schema.ts'

export const activitiesService = {
  async list(query: ListActivitiesQuery) {
    const where: Prisma.ActivityWhereInput = {
      ...(query.category ? { category: { equals: query.category } } : {}),
      ...(query.search
        ? { title: { contains: query.search, mode: 'insensitive' } }
        : {}),
    }

    return prisma.activity.findMany({
      where,
      orderBy: { title: 'asc' },
    })
  },

  async create(input: CreateActivityInput) {
    return prisma.activity.create({
      data: {
        title: input.title,
        category: input.category,
        description: input.description,
        imageUrl: input.imageUrl,
      },
    })
  },

  async update(id: string, input: UpdateActivityInput) {
    const existing = await prisma.activity.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That activity is not on the bill')
    }

    return prisma.activity.update({
      where: { id },
      data: {
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.category === undefined
          ? {}
          : { category: input.category || null }),
        ...(input.description === undefined
          ? {}
          : { description: input.description || null }),
        ...(input.imageUrl === undefined ? {} : { imageUrl: input.imageUrl }),
      },
    })
  },

  /** Everything, for the staff. */
  async listAll() {
    return prisma.activity.findMany({
      orderBy: { title: 'asc' },
      include: { _count: { select: { timetableSlots: true } } },
    })
  },
}
