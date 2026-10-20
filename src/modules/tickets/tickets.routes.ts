import { Router } from 'express'

import { requireAuth } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { ticketsService } from './tickets.service.ts'
import {
  purchaseTicketsSchema,
  setGuestSchema,
  ticketIdParamsSchema,
  type PurchaseTicketsInput,
  type SetGuestInput,
  type TicketIdParams,
} from './tickets.schema.ts'

export const ticketsRouter = Router()

/** The kinds of ticket on offer. */
ticketsRouter.get('/kinds', async (_req, res) => {
  res.json({ data: await ticketsService.listKinds() })
})

/** Step one: buy the tickets. */
ticketsRouter.post(
  '/purchase',
  requireAuth,
  validate({ body: purchaseTicketsSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: PurchaseTicketsInput }>(req)
    const order = await ticketsService.purchase(req.user!.id, body)

    res.status(201).json({ data: order })
  },
)

/** The tickets of the person who is signed in. */
ticketsRouter.get('/mine', requireAuth, async (req, res) => {
  res.json({ data: await ticketsService.listForUser(req.user!.id) })
})

/** Step two: say who the ticket is for. */
ticketsRouter.patch(
  '/:id',
  requireAuth,
  validate({ params: ticketIdParamsSchema, body: setGuestSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: TicketIdParams
      body: SetGuestInput
    }>(req)

    const ticket = await ticketsService.setGuest(
      params.id,
      body.guestName,
      body.guestBirthdate,
      req.user!,
    )

    res.json({ data: ticket })
  },
)
