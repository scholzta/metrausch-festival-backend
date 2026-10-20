import { Router } from 'express'

import { activitiesService } from './activities.service.ts'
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
    res.json({ data: await activitiesService.list(query) })
  },
)
