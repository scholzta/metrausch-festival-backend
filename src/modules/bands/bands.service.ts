import { prisma } from '../../db/prisma.ts'
import { type Prisma } from '../../generated/prisma/client.ts'
import { AppError } from '../../lib/app-error.ts'
import { asJson } from '../../lib/translations.ts'
import type {
  CreateBandInput,
  ListBandsQuery,
  UpdateBandInput,
} from './bands.schema.ts'

export const bandsService = {
  async create(input: CreateBandInput) {
    return prisma.band.create({
      data: {
        name: input.name,
        genre: input.genre,
        description: input.description,
        translations: asJson(input.translations ?? {}),
        imageUrl: input.imageUrl,
        spotifyUrl: input.spotifyUrl,
        bandcampUrl: input.bandcampUrl,
        websiteUrl: input.websiteUrl,
      },
    })
  },

  async update(id: string, input: UpdateBandInput) {
    const existing = await prisma.band.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That band is not on the bill')
    }

    return prisma.band.update({
      where: { id },
      data: {
        ...(input.name === undefined ? {} : { name: input.name }),
        ...(input.genre === undefined ? {} : { genre: input.genre }),
        ...(input.description === undefined
          ? {}
          : { description: input.description || null }),
        ...(input.translations === undefined
          ? {}
          : { translations: asJson(input.translations) }),
        ...(input.imageUrl === undefined ? {} : { imageUrl: input.imageUrl }),
        ...(input.spotifyUrl === undefined
          ? {}
          : { spotifyUrl: input.spotifyUrl }),
        ...(input.bandcampUrl === undefined
          ? {}
          : { bandcampUrl: input.bandcampUrl }),
        ...(input.websiteUrl === undefined
          ? {}
          : { websiteUrl: input.websiteUrl }),
      },
    })
  },

  /** Everything, for the staff. */
  async listAll() {
    return prisma.band.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { timetableSlots: true } } },
    })
  },

  async list(query: ListBandsQuery) {
    const where: Prisma.BandWhereInput = {
      ...(query.genre ? { genre: { equals: query.genre } } : {}),
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : {}),
    }

    const [items, total] = await Promise.all([
      prisma.band.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: query.offset,
        take: query.limit,
      }),
      prisma.band.count({ where }),
    ])

    return { items, total }
  },

  async getById(id: string) {
    const band = await prisma.band.findUnique({
      where: { id },
      include: {
        timetableSlots: {
          orderBy: { startTime: 'asc' },
          include: { activity: true },
        },
      },
    })

    if (!band) {
      throw AppError.notFound(`Band "${id}" not found`)
    }

    return band
  },

  async genres() {
    const bands = await prisma.band.findMany({ select: { genre: true } })
    const counts = new Map<string, number>()

    for (const band of bands) {
      counts.set(band.genre, (counts.get(band.genre) ?? 0) + 1)
    }

    return [...counts.entries()]
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => a.genre.localeCompare(b.genre))
  },
}
