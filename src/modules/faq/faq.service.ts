import { prisma } from '../../db/prisma.ts'
import { AppError } from '../../lib/app-error.ts'
import { asJson } from '../../lib/translations.ts'
import type {
  CreateFaqItemInput,
  ReorderFaqInput,
  UpdateFaqItemInput,
} from './faq.schema.ts'

export const faqService = {
  /** The published questions, in the order they are shown. */
  async listPublished() {
    return prisma.faqItem.findMany({
      where: { isPublished: true },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    })
  },

  /** Every question, published or not. */
  async listAll() {
    return prisma.faqItem.findMany({
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    })
  },

  async create(input: CreateFaqItemInput) {
    const last = await prisma.faqItem.findFirst({
      orderBy: { position: 'desc' },
      select: { position: true },
    })

    return prisma.faqItem.create({
      data: {
        question: input.question,
        answer: input.answer,
        translations: asJson(input.translations ?? {}),
        isPublished: input.isPublished,
        position: (last?.position ?? -1) + 1,
      },
    })
  },

  async update(id: string, input: UpdateFaqItemInput) {
    const existing = await prisma.faqItem.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That question is not in the list')
    }

    return prisma.faqItem.update({
      where: { id },
      data: {
        ...(input.question === undefined ? {} : { question: input.question }),
        ...(input.answer === undefined ? {} : { answer: input.answer }),
        ...(input.translations === undefined
          ? {}
          : { translations: asJson(input.translations) }),
        ...(input.isPublished === undefined
          ? {}
          : { isPublished: input.isPublished }),
      },
    })
  },

  async remove(id: string) {
    const existing = await prisma.faqItem.findUnique({
      where: { id },
      select: { id: true },
    })

    if (!existing) {
      throw AppError.notFound('That question is not in the list')
    }

    await prisma.faqItem.delete({ where: { id } })
  },

  /**
   * Puts the questions in a new order. The list is written back in one go,
   * so a half-finished drag never leaves the page in a strange order.
   */
  async reorder(input: ReorderFaqInput) {
    const known = await prisma.faqItem.findMany({
      select: { id: true },
    })
    const knownIds = new Set(known.map((item) => item.id))

    for (const id of input.ids) {
      if (!knownIds.has(id)) {
        throw AppError.notFound('One of those questions no longer exists')
      }
    }

    // A question added while the list was open keeps its place, after the
    // ones that were dragged.
    const ordered = [
      ...input.ids,
      ...known
        .filter((item) => !input.ids.includes(item.id))
        .map((item) => item.id),
    ]

    await prisma.$transaction(
      ordered.map((id, index) =>
        prisma.faqItem.update({
          where: { id },
          data: { position: index },
        }),
      ),
    )

    return this.listAll()
  },
}
