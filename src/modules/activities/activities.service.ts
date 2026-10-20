import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import type {
  CreateActivityInput,
  ListActivitiesQuery,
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
}
