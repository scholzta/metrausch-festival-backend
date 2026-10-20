import { Router } from 'express'

import { requireAuth } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { ticketsService } from './tickets.service.ts'
import {
  checkoutTicketsSchema,
  setGuestSchema,
  ticketIdParamsSchema,
  type CheckoutTicketsInput,
  type SetGuestInput,
  type TicketIdParams,
} from './tickets.schema.ts'

export const ticketsRouter = Router()

/** The kinds of ticket on offer. */
ticketsRouter.get('/kinds', async (_req, res) => {
  res.json({ data: await ticketsService.listKinds() })
})

/** The last step: the tickets are bought. */
ticketsRouter.post(
  '/checkout',
  requireAuth,
  validate({ body: checkoutTicketsSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CheckoutTicketsInput }>(req)
    const result = await ticketsService.checkout(req.user!.id, body)

    res.status(201).json({ data: result })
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
