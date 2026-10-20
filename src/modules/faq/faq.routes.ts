import { Router } from 'express'

import { requireAuth, requireRole } from '../../middleware/auth.ts'
import { getValidated, validate } from '../../middleware/validate.ts'
import { Role } from '../../generated/prisma/enums.ts'
import { faqService } from './faq.service.ts'
import {
  createFaqItemSchema,
  faqItemIdParamsSchema,
  reorderFaqSchema,
  updateFaqItemSchema,
  type CreateFaqItemInput,
  type FaqItemIdParams,
  type ReorderFaqInput,
  type UpdateFaqItemInput,
} from './faq.schema.ts'

export const faqRouter = Router()

/** The published questions, for the site. */
faqRouter.get('/', async (_req, res) => {
  res.json({ data: await faqService.listPublished() })
})

/** Every question, for the staff. */
faqRouter.get(
  '/all',
  requireAuth,
  requireRole(Role.MODERATOR, Role.ADMIN),
  async (_req, res) => {
    res.json({ data: await faqService.listAll() })
  },
)

/** Puts a new question in the list. */
faqRouter.post(
  '/',
  requireAuth,
  requireRole(Role.MODERATOR, Role.ADMIN),
  validate({ body: createFaqItemSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: CreateFaqItemInput }>(req)
    const item = await faqService.create(body)

    res.status(201).json({ data: item })
  },
)

/** Puts the questions in a new order. */
faqRouter.patch(
  '/order',
  requireAuth,
  requireRole(Role.MODERATOR, Role.ADMIN),
  validate({ body: reorderFaqSchema }),
  async (req, res) => {
    const { body } = getValidated<{ body: ReorderFaqInput }>(req)
    res.json({ data: await faqService.reorder(body) })
  },
)

/** Changes a question. */
faqRouter.patch(
  '/:id',
  requireAuth,
  requireRole(Role.MODERATOR, Role.ADMIN),
  validate({ params: faqItemIdParamsSchema, body: updateFaqItemSchema }),
  async (req, res) => {
    const { params, body } = getValidated<{
      params: FaqItemIdParams
      body: UpdateFaqItemInput
    }>(req)

    res.json({ data: await faqService.update(params.id, body) })
  },
)

/** Takes a question out of the list. */
faqRouter.delete(
  '/:id',
  requireAuth,
  requireRole(Role.MODERATOR, Role.ADMIN),
  validate({ params: faqItemIdParamsSchema }),
  async (req, res) => {
    const { params } = getValidated<{ params: FaqItemIdParams }>(req)
    await faqService.remove(params.id)

    res.json({ data: { ok: true } })
  },
)
