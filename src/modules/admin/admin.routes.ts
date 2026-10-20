import { Router } from 'express'

import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import { requireRole } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { Role } from '../../generated/prisma/enums.ts'
import {
  updateRoleSchema,
  userIdParamsSchema,
  type UpdateRoleInput,
  type UserIdParams,
} from '../auth/auth.schema.ts'

export const adminRouter = Router()

// Everything under here is for admins only.
adminRouter.use(requireRole(Role.ADMIN))

adminRouter.get('/users', async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search : ''

  const users = await prisma.user.findMany({
    where: search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' } },
            { fullName: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      createdAt: true,
      _count: { select: { sessions: true, orders: true, tickets: true } },
    },
  })

  res.json({ data: users })
})

adminRouter.patch(
  '/users/:id/role',
  validate({ params: userIdParamsSchema, body: updateRoleSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: UserIdParams
      body: UpdateRoleInput
    }>(req)

    if (params.id === req.user?.id) {
      throw new AppError(
        400,
        'You cannot change your own role',
        'SELF_ROLE_CHANGE',
      )
    }

    const user = await prisma.user.update({
      where: { id: params.id },
      data: { role: body.role },
      select: { id: true, email: true, fullName: true, role: true },
    })

    res.json({ data: user })
  },
)

/** A few numbers for the dashboard. */
adminRouter.get('/stats', async (_req, res) => {
  const [users, moderators, orders, tickets, checkedIn, merch] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: { role: { in: [Role.MODERATOR, Role.ADMIN] } },
      }),
      prisma.order.count(),
      prisma.ticket.count(),
      prisma.ticket.count({ where: { isCheckedIn: true } }),
      prisma.merchItem.count({ where: { isActive: true } }),
    ])

  res.json({
    data: { users, moderators, orders, tickets, checkedIn, merch },
  })
})
