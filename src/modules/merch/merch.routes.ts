import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'

export const merchRouter = Router()

merchRouter.get('/', async (_req, res) => {
  const items = await prisma.merchItem.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  })

  res.json({ data: items })
})
