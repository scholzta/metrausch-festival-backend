import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'
import { env } from '../../config/env.ts'
import { AppError } from '../../lib/app-error.ts'
import { requireRole } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { Role } from '../../generated/prisma/enums.ts'
import { activitiesService } from '../activities/activities.service.ts'
import {
  createActivitySchema,
  updateActivitySchema,
  type CreateActivityInput,
  type UpdateActivityInput,
} from '../activities/activities.schema.ts'
import {
  activityIdParamsSchema,
  type ActivityIdParams,
} from '../activities/activities.schema.ts'
import { bandsService } from '../bands/bands.service.ts'
import {
  bandIdParamsSchema,
  createBandSchema,
  updateBandSchema,
  type BandIdParams,
  type CreateBandInput,
  type UpdateBandInput,
} from '../bands/bands.schema.ts'
import {
  createMerchSchema,
  merchIdParamsSchema,
  updateMerchSchema,
  type CreateMerchInput,
  type MerchIdParams,
  type UpdateMerchInput,
} from '../merch/merch.schema.ts'
import { merchService } from '../merch/merch.service.ts'
import {
  orderItemIdParamsSchema,
  updatePickupSchema,
  type OrderItemIdParams,
  type UpdatePickupInput,
} from '../orders/orders.schema.ts'
import { ordersService } from '../orders/orders.service.ts'
import {
  createTicketKindSchema,
  ticketKindIdParamsSchema,
  updateTicketKindSchema,
  type CreateTicketKindInput,
  type TicketKindIdParams,
  type UpdateTicketKindInput,
} from '../tickets/ticket-kinds.schema.ts'
import {
  ticketIdParamsSchema,
  ticketLookupSchema,
  updateTicketFlagsSchema,
  type TicketIdParams,
  type TicketLookupInput,
  type UpdateTicketFlagsInput,
} from '../tickets/tickets.schema.ts'
import { ticketsService } from '../tickets/tickets.service.ts'
import {
  createSlotSchema,
  slotIdParamsSchema,
  updateSlotSchema,
  type CreateSlotInput,
  type SlotIdParams,
  type UpdateSlotInput,
} from '../timetable/timetable.schema.ts'
import { timetableService } from '../timetable/timetable.service.ts'
import { staffOrdersService } from './staff-orders.service.ts'
import {
  updateMerchItemFlagsSchema,
  merchItemIdParamsSchema,
  type MerchItemIdParams,
  type UpdateMerchItemFlagsInput,
} from './merch-item-flags.schema.ts'
import { uploadImage, uploadPath } from './uploads.ts'

export const staffRouter = Router()

// Moderators and admins both work the gate.
staffRouter.use(requireRole(Role.MODERATOR, Role.ADMIN))

/** Who is expected at the gate, and who has already come through. */
staffRouter.get('/check-in', async (_req, res) => {
  const [tickets, checkedIn, merchPending, merchCollected] = await Promise.all([
    prisma.ticket.count(),
    prisma.ticket.count({ where: { isCheckedIn: true } }),
    prisma.orderMerchItem.count({ where: { pickupStatus: 'PENDING' } }),
    prisma.orderMerchItem.count({ where: { pickupStatus: 'COLLECTED' } }),
  ])

  res.json({
    data: { tickets, checkedIn, merchPending, merchCollected },
  })
})

/** The most recent arrivals, for the gate list. */
staffRouter.get('/arrivals', async (_req, res) => {
  const arrivals = await prisma.ticket.findMany({
    where: { isCheckedIn: true },
    orderBy: { checkedInAt: 'desc' },
    take: 20,
    select: {
      id: true,
      kind: { select: { id: true, name: true } },
      guestName: true,
      guestBirthdate: true,
      checkedInAt: true,
      user: { select: { id: true, fullName: true, email: true } },
    },
  })

  res.json({ data: arrivals })
})

/**
 * Everything the programme form needs to offer as a choice: the acts and
 * activities that already exist, and the places they can be put.
 */
staffRouter.get('/options', async (_req, res) => {
  const [bands, activities] = await Promise.all([
    prisma.band.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, genre: true, imageUrl: true },
    }),
    prisma.activity.findMany({
      orderBy: { title: 'asc' },
      select: { id: true, title: true, category: true, imageUrl: true },
    }),
  ])

  res.json({ data: { bands, activities } })
})

/**
 * Takes an image and returns the path it can be reached at. Staff only —
 * the files are served from the same place as the API.
 */
staffRouter.post(
  '/uploads',
  (req, res, next) => {
    uploadImage.single('image')(req, res, (error: unknown) => {
      if (error) {
        next(
          error instanceof AppError
            ? error
            : new AppError(
                400,
                error instanceof Error
                  ? error.message
                  : 'That image could not be taken',
                'UPLOAD_FAILED',
              ),
        )
        return
      }
      next()
    })
  },
  (req, res) => {
    const file = req.file

    if (!file) {
      throw new AppError(400, 'No image was sent', 'NO_IMAGE')
    }

    res.status(201).json({
      data: {
        url: uploadPath(file.filename),
        filename: file.filename,
        size: file.size,
      },
    })
  },
)

/** Everything on the bill, for the staff. */
staffRouter.get('/bands', async (_req, res) => {
  res.json({ data: await bandsService.listAll() })
})

/** Puts a new act on the bill. */
staffRouter.post(
  '/bands',
  validate({ body: createBandSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateBandInput }>(req)
    const band = await bandsService.create(body)

    res.status(201).json({ data: band })
  },
)

/** Changes an act. */
staffRouter.patch(
  '/bands/:id',
  validate({ params: bandIdParamsSchema, body: updateBandSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: BandIdParams
      body: UpdateBandInput
    }>(req)

    res.json({ data: await bandsService.update(params.id, body) })
  },
)

/** Everything on the programme, for the staff. */
staffRouter.get('/activities', async (_req, res) => {
  res.json({ data: await activitiesService.listAll() })
})

/** Puts a new activity on the bill. */
staffRouter.post(
  '/activities',
  validate({ body: createActivitySchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateActivityInput }>(req)
    const activity = await activitiesService.create(body)

    res.status(201).json({ data: activity })
  },
)

/** Changes an activity. */
staffRouter.patch(
  '/activities/:id',
  validate({ params: activityIdParamsSchema, body: updateActivitySchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: ActivityIdParams
      body: UpdateActivityInput
    }>(req)

    res.json({ data: await activitiesService.update(params.id, body) })
  },
)

/** The kinds of ticket on offer, including the ones taken down. */
staffRouter.get('/ticket-kinds', async (_req, res) => {
  res.json({ data: await ticketsService.listAllKinds() })
})

/** Puts a new kind of ticket on sale. */
staffRouter.post(
  '/ticket-kinds',
  validate({ body: createTicketKindSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateTicketKindInput }>(req)
    const kind = await ticketsService.createKind(body)

    res.status(201).json({ data: kind })
  },
)

/** Changes a kind of ticket. */
staffRouter.patch(
  '/ticket-kinds/:id',
  validate({ params: ticketKindIdParamsSchema, body: updateTicketKindSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: TicketKindIdParams
      body: UpdateTicketKindInput
    }>(req)

    res.json({ data: await ticketsService.updateKind(params.id, body) })
  },
)

/** Every ticket, for the gate. */
staffRouter.get('/tickets', async (_req, res) => {
  res.json({ data: await ticketsService.listAll() })
})

/** Finds a ticket by the code the guest shows. */
staffRouter.get(
  '/tickets/lookup',
  validate({ query: ticketLookupSchema }),
  async (req, res) => {
    const { query } = getValidated<{ query: TicketLookupInput }>(req)
    res.json({ data: await ticketsService.lookup(query.code) })
  },
)

/** Ticks a ticket off: whether it is paid for, and whether it has been used. */
staffRouter.patch(
  '/tickets/:id',
  validate({ params: ticketIdParamsSchema, body: updateTicketFlagsSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: TicketIdParams
      body: UpdateTicketFlagsInput
    }>(req)

    const ticket = await ticketsService.setFlags(params.id, body, req.user!.id)

    res.json({ data: ticket })
  },
)

/** Every order that holds tickets. */
staffRouter.get('/ticket-orders', async (_req, res) => {
  res.json({
    data: await staffOrdersService.ticketOrders(env.MINIMUM_AGE),
  })
})

/** Every order that holds merch. */
staffRouter.get('/merch-orders', async (_req, res) => {
  res.json({ data: await staffOrdersService.merchOrders() })
})

/** Ticks a line of a merch order: paid for, and handed over. */
staffRouter.patch(
  '/merch-items/:id',
  validate({
    params: merchItemIdParamsSchema,
    body: updateMerchItemFlagsSchema,
  }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: MerchItemIdParams
      body: UpdateMerchItemFlagsInput
    }>(req)

    const item = await staffOrdersService.setMerchItemFlags(params.id, body)

    res.json({ data: item })
  },
)

/** Everything on the stall, including what has been taken down. */
staffRouter.get('/merch', async (_req, res) => {
  res.json({ data: await merchService.listAll() })
})

/** Puts a new ware on the stall. */
staffRouter.post(
  '/merch',
  validate({ body: createMerchSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateMerchInput }>(req)
    const item = await merchService.create(body)

    res.status(201).json({ data: item })
  },
)

/** Changes a ware. */
staffRouter.patch(
  '/merch/:id',
  validate({ params: merchIdParamsSchema, body: updateMerchSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: MerchIdParams
      body: UpdateMerchInput
    }>(req)

    res.json({ data: await merchService.update(params.id, body) })
  },
)

/** The orders waiting to be picked up. */
staffRouter.get('/orders', async (_req, res) => {
  res.json({ data: await ordersService.listAll() })
})

/** Marks one line of an order as collected. */
staffRouter.patch(
  '/order-items/:id',
  validate({ params: orderItemIdParamsSchema, body: updatePickupSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: OrderItemIdParams
      body: UpdatePickupInput
    }>(req)

    const item = await ordersService.setPickupStatus(
      params.id,
      body.pickupStatus,
      req.user!.id,
    )

    res.json({ data: item })
  },
)

/** Puts a new act on the bill. */
staffRouter.post(
  '/bands',
  validate({ body: createBandSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateBandInput }>(req)
    const band = await bandsService.create(body)

    res.status(201).json({ data: band })
  },
)

/** Puts a new activity on the bill. */
staffRouter.post(
  '/activities',
  validate({ body: createActivitySchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateActivityInput }>(req)
    const activity = await activitiesService.create(body)

    res.status(201).json({ data: activity })
  },
)

/** Schedules an act or an activity. */
staffRouter.post(
  '/slots',
  validate({ body: createSlotSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateSlotInput }>(req)

    const overlaps = await prisma.timetableSlot.findFirst({
      where: {
        location: body.location,
        startTime: { lt: body.endTime },
        endTime: { gt: body.startTime },
      },
      select: { id: true },
    })

    if (overlaps) {
      throw new AppError(
        409,
        'Something else is already in that place at that time',
        'SLOT_TAKEN',
      )
    }

    const slot = await timetableService.create(body)

    res.status(201).json({ data: slot })
  },
)

/** Moves a slot to another time or place. */
staffRouter.patch(
  '/slots/:id',
  validate({ params: slotIdParamsSchema, body: updateSlotSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: SlotIdParams
      body: UpdateSlotInput
    }>(req)

    res.json({ data: await timetableService.update(params.id, body) })
  },
)
