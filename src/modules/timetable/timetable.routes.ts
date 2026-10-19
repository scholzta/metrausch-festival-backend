import { Router } from 'express'

import { getValidated, validate } from '../../middleware/validate.ts'
import { timetableService } from './timetable.service.ts'
import {
  listTimetableQuerySchema,
  type ListTimetableQuery,
} from './timetable.schema.ts'

export const timetableRouter = Router()

timetableRouter.get(
  '/',
  validate({ query: listTimetableQuerySchema }),
  async (req, res) => {
    const { query } = getValidated<{ query: ListTimetableQuery }>(req)
    const { items, total } = await timetableService.list(query)

    res.json({
      data: items,
      meta: { total, limit: query.limit, offset: query.offset },
    })
  },
)
