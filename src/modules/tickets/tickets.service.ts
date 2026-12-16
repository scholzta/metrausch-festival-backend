import { createHash, randomBytes } from 'node:crypto'

import { prisma } from '../../db/prisma.ts'
import { env } from '../../config/env.ts'
import { AppError } from '../../lib/app-error.ts'
import { uniqueSlug } from '../../lib/slug.ts'

import { sendEmail } from '../../lib/email/email.service.ts'
import { createTicketOrderEmail } from '../../lib/email/email.templates.ts'

import type { Role } from '../../generated/prisma/enums.ts'
import type {
  CreateTicketKindInput,
  UpdateTicketKindInput,
} from './ticket-kinds.schema.ts'
import type { CheckoutTicketsInput } from './tickets.schema.ts'
/** How a ticket looks to the person holding it. */
export interface TicketView {
  id: string
  code: string
  kind: { id: string; name: string; validDays: number[] }
  guestName: string | null
  guestBirthdate: string | null
  /** True when the guest is too young for the festival. */
  underAge: boolean
  /** Whether the money has been taken. */
  isPaid: boolean
  paidAt: string | null
  /** Whether the guest has been through the gate. */
  isUsed: boolean
  usedAt: string | null
  createdAt: string
  /** False while the guest details are still missing. */
  complete: boolean
}

const ticketInclude = {
  kind: { select: { id: true, name: true, validDays: true } },
} as const

/** The short code a guest shows at the gate. */
function referenceOf(hash: string): string {
  return hash.slice(0, 8).toUpperCase()
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function ageOn(birthdate: Date, on: Date): number {
  let age = on.getFullYear() - birthdate.getFullYear()
  const month = on.getMonth() - birthdate.getMonth()

  if (month < 0 || (month === 0 && on.getDate() < birthdate.getDate())) {
    age -= 1
  }

  return age
}

export const ticketsService = {
  /** The kinds on offer. */
  async listKinds(includeInactive = false) {
    return prisma.ticketKind.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { priceCents: 'asc' },
    })
  },

  /** Every kind, for the staff, with how many have been sold. */
  async listAllKinds() {
    return prisma.ticketKind.findMany({
      orderBy: { priceCents: 'asc' },
      include: { _count: { select: { tickets: true } } },
    })
  },

  async createKind(input: CreateTicketKindInput) {
    const slug = await uniqueSlug(input.name, async (candidate) => {
      const existing = await prisma.ticketKind.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
      return existing !== null
    })

    return prisma.ticketKind.create({
      data: {
        slug,
        name: input.name,
        description: input.description,
        priceCents: input.priceCents,
        validDays: input.validDays,
        isActive: input.isActive,
      },
    })
  },

  async updateKind(id: string, input: UpdateTicketKindInput) {
    const existing = await prisma.ticketKind.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That kind of ticket is not on sale')
    }

    return prisma.ticketKind.update({
      where: { id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.description === undefined
          ? {}
          : { description: input.description }),
        ...(input.priceCents === undefined
          ? {}
          : { priceCents: input.priceCents }),
        ...(input.validDays === undefined
          ? {}
          : { validDays: input.validDays }),
        ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
      },
    })
  },

  /**
   * The last step. The tickets have been chosen and every one of them has a
   * name and a birthdate; now they are bought.
   */
  async checkout(userId: string, input: CheckoutTicketsInput) {
    const kindIds = [...new Set(input.items.map((item) => item.kindId))]
    const kinds = await prisma.ticketKind.findMany({
      where: { id: { in: kindIds } },
    })

    const byId = new Map(kinds.map((kind) => [kind.id, kind]))

    for (const item of input.items) {
      const kind = byId.get(item.kindId)

      if (!kind || !kind.isActive) {
        throw new AppError(
          400,
          'One of those tickets is no longer on sale',
          'KIND_UNAVAILABLE',
        )
      }
    }

    const totalCents = input.items.reduce((sum, item) => {
      return sum + byId.get(item.kindId)!.priceCents
    }, 0)

    const order = await prisma.order.create({
      data: {
        userId,
        totalCents,
        tickets: {
          create: input.items.map((item) => ({
            userId,
            kindId: item.kindId,
            guestName: item.guestName,
            guestBirthdate: item.guestBirthdate,
            qrCodeHash: hashToken(randomBytes(24).toString('base64url')),
          })),
        },
      },
      include: {
        user: {
          select: {
            email: true,
            fullName: true,
          },
        },
        tickets: {
          include: {
            ...ticketInclude,
            kind: {
              select: {
                id: true,
                name: true,
                validDays: true,
                priceCents: true,
              },
            },
          },
        },
      },
    })

    const email = createTicketOrderEmail({
      fullName: order.user.fullName,
      orderId: order.id,
      orderDate: order.createdAt,
      totalCents: order.totalCents,
      tickets: order.tickets,
    })

    try {
      await sendEmail({
        to: order.user.email,
        ...email,
      })
    } catch (error) {
      console.error('Failed to send ticket order confirmation:', error)
    }

    return {
      orderId: order.id,
      totalCents: order.totalCents,
      tickets: order.tickets.map((ticket) => toView(ticket)),
    }
  },

  /**
   * Step two. Says who the ticket is for. The person who bought it may do
   * this, and so may the staff, who often fill it in at the desk.
   */
  async setGuest(
    ticketId: string,
    guestName: string,
    guestBirthdate: Date,
    actor: { id: string; role: Role },
  ) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, userId: true, isCheckedIn: true },
    })

    if (!ticket) {
      throw AppError.notFound('That ticket does not exist')
    }

    const isStaff = actor.role === 'ADMIN' || actor.role === 'MODERATOR'

    if (ticket.userId !== actor.id && !isStaff) {
      throw new AppError(403, 'That ticket is not yours', 'FORBIDDEN')
    }

    if (ticket.isCheckedIn) {
      throw new AppError(
        409,
        'That ticket has already been used',
        'ALREADY_CHECKED_IN',
      )
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: { guestName, guestBirthdate },
      include: ticketInclude,
    })

    return toView(updated)
  },

  /** The tickets of one person. */
  async listForUser(userId: string) {
    const tickets = await prisma.ticket.findMany({
      where: { userId },
      // A stable order, so a row does not move while it is being ticked.
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: ticketInclude,
    })

    return tickets.map((ticket) => toView(ticket))
  },

  /** Every ticket, for the gate. */
  async listAll() {
    const tickets = await prisma.ticket.findMany({
      // A stable order, so a row does not move while it is being ticked.
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 200,
      include: {
        ...ticketInclude,
        user: { select: { id: true, fullName: true, email: true } },
      },
    })

    return tickets.map((ticket) => ({
      ...toView(ticket),
      user: ticket.user,
    }))
  },

  /**
   * Ticks a ticket off at the gate: whether the money has been taken, and
   * whether the guest has been through.
   */
  async setFlags(
    ticketId: string,
    flags: { isPaid?: boolean; isUsed?: boolean },
    staffId: string,
  ) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, guestName: true, guestBirthdate: true },
    })

    if (!ticket) {
      throw AppError.notFound('That ticket does not exist')
    }

    // A ticket cannot be used before anybody is named on it.
    if (flags.isUsed && (!ticket.guestName || !ticket.guestBirthdate)) {
      throw new AppError(
        409,
        'Nobody has been named on that ticket yet',
        'GUEST_MISSING',
      )
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        ...(flags.isPaid === undefined
          ? {}
          : {
              isPaid: flags.isPaid,
              paidAt: flags.isPaid ? new Date() : null,
            }),
        ...(flags.isUsed === undefined
          ? {}
          : {
              isCheckedIn: flags.isUsed,
              checkedInAt: flags.isUsed ? new Date() : null,
              checkedInBy: flags.isUsed ? staffId : null,
            }),
      },
      include: ticketInclude,
    })

    return toView(updated)
  },

  /** Finds a ticket by the code the guest shows. */
  async lookup(code: string) {
    // The code is the first few letters of the ticket's own hash, so it is
    // matched against the hash rather than hashed again.
    const prefix = code.trim().toLowerCase()

    const ticket = await prisma.ticket.findFirst({
      where: { qrCodeHash: { startsWith: prefix } },
      include: {
        ...ticketInclude,
        user: { select: { id: true, fullName: true, email: true } },
      },
    })

    if (!ticket) {
      throw AppError.notFound('No ticket answers to that code')
    }

    return { ...toView(ticket), user: ticket.user }
  },

  /** Checks a ticket in at the gate. */
  async checkIn(ticketId: string, staffId: string) {
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: {
        id: true,
        isCheckedIn: true,
        guestName: true,
        guestBirthdate: true,
      },
    })

    if (!ticket) {
      throw AppError.notFound('That ticket does not exist')
    }

    if (ticket.isCheckedIn) {
      throw new AppError(
        409,
        'That ticket has already been used',
        'ALREADY_CHECKED_IN',
      )
    }

    if (!ticket.guestName || !ticket.guestBirthdate) {
      throw new AppError(
        409,
        'Nobody has been named on that ticket yet',
        'GUEST_MISSING',
      )
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        isCheckedIn: true,
        checkedInAt: new Date(),
        checkedInBy: staffId,
      },
      include: ticketInclude,
    })

    return toView(updated)
  },
}

/** Turns a ticket into the shape the API returns. */
function toView(ticket: {
  id: string
  qrCodeHash: string
  guestName: string | null
  guestBirthdate: Date | null
  isPaid: boolean
  paidAt: Date | null
  isCheckedIn: boolean
  checkedInAt: Date | null
  createdAt: Date
  kind: { id: string; name: string; validDays: number[] }
}): TicketView {
  const age = ticket.guestBirthdate
    ? ageOn(ticket.guestBirthdate, new Date())
    : null

  return {
    id: ticket.id,
    code: referenceOf(ticket.qrCodeHash),
    kind: ticket.kind,
    guestName: ticket.guestName,
    guestBirthdate: ticket.guestBirthdate?.toISOString().slice(0, 10) ?? null,
    underAge: age !== null && age < env.MINIMUM_AGE,
    isPaid: ticket.isPaid,
    paidAt: ticket.paidAt?.toISOString() ?? null,
    isUsed: ticket.isCheckedIn,
    usedAt: ticket.checkedInAt?.toISOString() ?? null,
    createdAt: ticket.createdAt.toISOString(),
    complete: Boolean(ticket.guestName && ticket.guestBirthdate),
  }
}
