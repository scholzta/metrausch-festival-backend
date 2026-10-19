import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'

export const healthRouter = Router()

healthRouter.get('/', async (_req, res) => {
  let database = 'up' as 'up' | 'down'

  try {
    await prisma.$queryRaw`SELECT 1`
  } catch {
    database = 'down'
  }

  res.status(database === 'up' ? 200 : 503).json({
    data: {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  })
})
