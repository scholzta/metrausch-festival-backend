import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'
import { requireRole } from '../../middleware/auth.ts'
import { Role } from '../../generated/prisma/enums.ts'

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
