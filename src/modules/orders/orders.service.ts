import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import type { CreateOrderInput } from './orders.schema.ts'

/** One line of an order, with the choices that were made. */
interface OrderLine {
  merchId: string
  quantity: number
  selectedSize?: string | undefined
  selectedColor?: string | undefined
}

export const ordersService = {
  /**
   * Places an order. The price always comes from the stall, never from the
   * basket, and a size or colour that is not offered is refused.
   */
  async create(userId: string, input: CreateOrderInput) {
    const lines = mergeLines(input.items)
    const merchIds = [...new Set(lines.map((line) => line.merchId))]

    const items = await prisma.merchItem.findMany({
      where: { id: { in: merchIds }, isActive: true },
    })

    if (items.length !== merchIds.length) {
      throw new AppError(
        400,
        'Something in your basket is no longer on the stall',
        'MERCH_UNAVAILABLE',
      )
    }

    const byId = new Map(items.map((item) => [item.id, item]))

    for (const line of lines) {
      const item = byId.get(line.merchId)!

      if (
        line.selectedSize &&
        item.availableSizes.length > 0 &&
        !item.availableSizes.includes(line.selectedSize)
      ) {
        throw new AppError(
          400,
          `${item.name} is not made in that size`,
          'SIZE_UNAVAILABLE',
        )
      }

      if (
        line.selectedColor &&
        item.availableColors.length > 0 &&
        !item.availableColors.includes(line.selectedColor)
      ) {
        throw new AppError(
          400,
          `${item.name} is not made in that colour`,
          'COLOR_UNAVAILABLE',
        )
      }
    }

    const totalCents = lines.reduce((sum, line) => {
      return sum + byId.get(line.merchId)!.priceCents * line.quantity
    }, 0)

    return prisma.order.create({
      data: {
        userId,
        totalCents,
        merchItems: {
          create: lines.map((line) => ({
            merchId: line.merchId,
            quantity: line.quantity,
            selectedSize: line.selectedSize,
            selectedColor: line.selectedColor,
          })),
        },
      },
      include: { merchItems: { include: { merch: true } } },
    })
  },

  /** The orders of one person. */
  async listForUser(userId: string) {
    return prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { merchItems: { include: { merch: true } } },
    })
  },

  /** Every order, for the staff at the stall. */
  async listAll() {
    return prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        merchItems: { include: { merch: true } },
      },
    })
  },

  /** Marks one line of an order as collected, or puts it back. */
  async setPickupStatus(
    orderItemId: string,
    pickupStatus: 'PENDING' | 'COLLECTED' | 'CANCELLED',
    collectedByMod: string | null,
  ) {
    const item = await prisma.orderMerchItem.findUnique({
      where: { id: orderItemId },
      select: { id: true },
    })

    if (!item) {
      throw AppError.notFound('That order line does not exist')
    }

    return prisma.orderMerchItem.update({
      where: { id: orderItemId },
      data: {
        pickupStatus,
        collectedAt: pickupStatus === 'COLLECTED' ? new Date() : null,
        collectedByMod: pickupStatus === 'COLLECTED' ? collectedByMod : null,
      },
      include: { merch: true },
    })
  },
}

/**
 * Two lines of the same thing in the same size and colour are one line.
 */
function mergeLines(lines: OrderLine[]): OrderLine[] {
  const merged = new Map<string, OrderLine>()

  for (const line of lines) {
    const key = `${line.merchId}|${line.selectedSize ?? ''}|${line.selectedColor ?? ''}`
    const existing = merged.get(key)

    if (existing) {
      existing.quantity += line.quantity
    } else {
      merged.set(key, { ...line })
    }
  }

  return [...merged.values()]
}
