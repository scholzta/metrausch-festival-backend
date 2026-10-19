import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'
import type { LocationType } from '../../generated/prisma/enums.ts'
import { locations } from './locations.config.ts'

export const locationsRouter = Router()

locationsRouter.get('/', async (_req, res) => {
  const slots = await prisma.timetableSlot.findMany({
    select: { location: true },
  })

  const slotsByLocation = new Map<LocationType, number>()
  for (const slot of slots) {
    slotsByLocation.set(
      slot.location,
      (slotsByLocation.get(slot.location) ?? 0) + 1,
    )
  }

  const data = locations.map((info) => ({
    ...info,
    slotCount: slotsByLocation.get(info.location) ?? 0,
  }))

  res.json({ data })
})
