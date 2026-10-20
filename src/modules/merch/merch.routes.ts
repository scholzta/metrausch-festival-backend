import { Router } from 'express'

import { merchService } from './merch.service.ts'

export const merchRouter = Router()

/** The wares on sale. */
merchRouter.get('/', async (_req, res) => {
  res.json({ data: await merchService.listActive() })
})
