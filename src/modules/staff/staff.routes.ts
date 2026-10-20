import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import { requireRole } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { Role } from '../../generated/prisma/enums.ts'
import { activitiesService } from '../activities/activities.service.ts'
import {
  createActivitySchema,
  type CreateActivityInput,
} from '../activities/activities.schema.ts'
import { bandsService } from '../bands/bands.service.ts'
import {
  createBandSchema,
  type CreateBandInput,
} from '../bands/bands.schema.ts'
import {
  createSlotSchema,
  type CreateSlotInput,
} from '../timetable/timetable.schema.ts'
import { timetableService } from '../timetable/timetable.service.ts'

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
      type: true,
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
      select: { id: true, name: true, genre: true },
    }),
    prisma.activity.findMany({
      orderBy: { title: 'asc' },
      select: { id: true, title: true, category: true },
    }),
  ])

  res.json({ data: { bands, activities } })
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
