import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import {
  listActivitiesQuerySchema,
  type ListActivitiesQuery,
} from './activities.schema.ts'

export const activitiesRouter = Router()

activitiesRouter.get(
  '/',
  validate({ query: listActivitiesQuerySchema }),
  async (req, res) => {
    const { query } = getValidated<{ query: ListActivitiesQuery }>(req)

    const where: Prisma.ActivityWhereInput = {
      ...(query.category ? { category: { equals: query.category } } : {}),
      ...(query.search
        ? { title: { contains: query.search, mode: 'insensitive' } }
        : {}),
    }

    const items = await prisma.activity.findMany({
      where,
      orderBy: { title: 'asc' },
    })

    res.json({ data: items })
  },
)
