import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'

/** A ticket order, as the staff see it. */
export interface TicketOrderView {
  id: string
  totalCents: number
  createdAt: string
  buyer: { id: string; fullName: string; email: string }
  tickets: {
    id: string
    code: string
    guestName: string | null
    guestBirthdate: string | null
    underAge: boolean
    isPaid: boolean
    isUsed: boolean
    kind: { id: string; name: string }
  }[]
}

/** A merch order, as the staff see it. */
export interface MerchOrderView {
  id: string
  totalCents: number
  createdAt: string
  buyer: { id: string; fullName: string; email: string }
  items: {
    id: string
    quantity: number
    selectedSize: string | null
    selectedColor: string | null
    isPaid: boolean
    pickupStatus: 'PENDING' | 'COLLECTED' | 'CANCELLED'
    merch: { id: string; name: string; priceCents: number }
  }[]
}

function ageOn(birthdate: Date, on: Date): number {
  let age = on.getFullYear() - birthdate.getFullYear()
  const month = on.getMonth() - birthdate.getMonth()

  if (month < 0 || (month === 0 && on.getDate() < birthdate.getDate())) {
    age -= 1
  }

  return age
}

export const staffOrdersService = {
  /** Every order that holds tickets. */
  async ticketOrders(minimumAge: number): Promise<TicketOrderView[]> {
    const orders = await prisma.order.findMany({
      where: { tickets: { some: {} } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        tickets: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: { kind: { select: { id: true, name: true } } },
        },
      },
    })

    return orders.map((order) => ({
      id: order.id,
      totalCents: order.totalCents,
      createdAt: order.createdAt.toISOString(),
      buyer: order.user,
      tickets: order.tickets.map((ticket) => {
        const age = ticket.guestBirthdate
          ? ageOn(ticket.guestBirthdate, new Date())
          : null

        return {
          id: ticket.id,
          code: ticket.qrCodeHash.slice(0, 8).toUpperCase(),
          guestName: ticket.guestName,
          guestBirthdate:
            ticket.guestBirthdate?.toISOString().slice(0, 10) ?? null,
          underAge: age !== null && age < minimumAge,
          isPaid: ticket.isPaid,
          isUsed: ticket.isCheckedIn,
          kind: ticket.kind,
        }
      }),
    }))
  },

  /** Every order that holds merch. */
  async merchOrders(): Promise<MerchOrderView[]> {
    const orders = await prisma.order.findMany({
      where: { merchItems: { some: {} } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        merchItems: {
          orderBy: [{ id: 'asc' }],
          include: {
            merch: { select: { id: true, name: true, priceCents: true } },
          },
        },
      },
    })

    return orders.map((order) => ({
      id: order.id,
      totalCents: order.totalCents,
      createdAt: order.createdAt.toISOString(),
      buyer: order.user,
      items: order.merchItems.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        isPaid: item.isPaid,
        pickupStatus: item.pickupStatus,
        merch: item.merch,
      })),
    }))
  },

  /**
   * Ticks a line of a merch order: whether the money has been taken, and
   * whether the wares have been handed over.
   */
  async setMerchItemFlags(
    itemId: string,
    flags: {
      isPaid?: boolean
      pickupStatus?: 'PENDING' | 'COLLECTED' | 'CANCELLED'
    },
  ) {
    const existing = await prisma.orderMerchItem.findUnique({
      where: { id: itemId },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That order line does not exist')
    }

    const item = await prisma.orderMerchItem.update({
      where: { id: itemId },
      data: {
        ...(flags.isPaid === undefined
          ? {}
          : {
              isPaid: flags.isPaid,
              paidAt: flags.isPaid ? new Date() : null,
            }),
        ...(flags.pickupStatus === undefined
          ? {}
          : { pickupStatus: flags.pickupStatus }),
      },
      include: {
        merch: { select: { id: true, name: true, priceCents: true } },
      },
    })

    return {
      id: item.id,
      quantity: item.quantity,
      selectedSize: item.selectedSize,
      selectedColor: item.selectedColor,
      isPaid: item.isPaid,
      pickupStatus: item.pickupStatus,
      merch: item.merch,
    }
  },
}
