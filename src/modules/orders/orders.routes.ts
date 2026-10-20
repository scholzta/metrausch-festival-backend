import { Router } from 'express'

import { requireAuth } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { ordersService } from './orders.service.ts'
import { createOrderSchema, type CreateOrderInput } from './orders.schema.ts'

export const ordersRouter = Router()

ordersRouter.use(requireAuth)

/** Places an order. */
ordersRouter.post(
  '/',
  validate({ body: createOrderSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateOrderInput }>(req)
    const order = await ordersService.create(req.user!.id, body)

    res.status(201).json({ data: order })
  },
)

/** The orders of the person who is signed in. */
ordersRouter.get('/', async (req, res) => {
  res.json({ data: await ordersService.listForUser(req.user!.id) })
})
