import { Router } from 'express'

import { getValidated, validate } from '../../middleware/validate.ts'
import { bandsService } from './bands.service.ts'
import {
  bandIdParamsSchema,
  listBandsQuerySchema,
  type BandIdParams,
  type ListBandsQuery,
} from './bands.schema.ts'

export const bandsRouter = Router()

bandsRouter.get(
  '/',
  validate({ query: listBandsQuerySchema }),
  async (req, res) => {
    const { query } = getValidated<{ query: ListBandsQuery }>(req)
    const { items, total } = await bandsService.list(query)

    res.json({
      data: items,
      meta: { total, limit: query.limit, offset: query.offset },
    })
  },
)

bandsRouter.get('/genres', async (_req, res) => {
  res.json({ data: await bandsService.genres() })
})

bandsRouter.get(
  '/:id',
  validate({ params: bandIdParamsSchema }),
  async (req, res) => {
    const { params } = getValidated<{ params: BandIdParams }>(req)
    res.json({ data: await bandsService.getById(params.id) })
  },
)
