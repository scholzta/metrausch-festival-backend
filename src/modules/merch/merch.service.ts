import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import { asJson } from '../../lib/translations.ts'
import type { CreateMerchInput, UpdateMerchInput } from './merch.schema.ts'

export const merchService = {
  /** The wares on sale. */
  async listActive() {
    return prisma.merchItem.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    })
  },

  /** Everything, including what has been taken off the stall. */
  async listAll() {
    return prisma.merchItem.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { orderItems: true } } },
    })
  },

  async create(input: CreateMerchInput) {
    return prisma.merchItem.create({
      data: {
        name: input.name,
        description: input.description,
        translations: asJson(input.translations ?? {}),
        priceCents: input.priceCents,
        imageUrl: input.imageUrl,
        availableSizes: input.availableSizes,
        availableColors: input.availableColors,
        isActive: input.isActive,
      },
    })
  },

  async update(id: string, input: UpdateMerchInput) {
    const existing = await prisma.merchItem.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That item is not on the stall')
    }

    return prisma.merchItem.update({
      where: { id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.description === undefined
          ? {}
          : { description: input.description }),
        ...(input.translations === undefined
          ? {}
          : { translations: asJson(input.translations) }),
        ...(input.priceCents === undefined
          ? {}
          : { priceCents: input.priceCents }),
        ...(input.imageUrl === undefined ? {} : { imageUrl: input.imageUrl }),
        ...(input.availableSizes === undefined
          ? {}
          : { availableSizes: input.availableSizes }),
        ...(input.availableColors === undefined
          ? {}
          : { availableColors: input.availableColors }),
        ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
      },
    })
  },
}
