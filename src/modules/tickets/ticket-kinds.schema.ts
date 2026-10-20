import { z } from 'zod'

/** A kind of ticket the staff may offer. */
export const createTicketKindSchema = z.object({
  name: z.string().min(1, 'A ticket needs a name').max(80).trim(),
  description: z.string().max(500).optional(),
  priceCents: z.coerce
    .number()
    .int('The price must be whole cents')
    .min(0, 'The price cannot be negative')
    .max(1_000_000),
  /**
   * The days of the festival this ticket covers, counted from Thursday:
   * 0 is Thursday, 1 Friday, 2 Saturday, 3 Sunday.
   */
  validDays: z.array(z.coerce.number().int().min(0).max(3)).max(4).default([]),
  isActive: z.boolean().default(true),
})

export type CreateTicketKindInput = z.infer<typeof createTicketKindSchema>

export const updateTicketKindSchema = createTicketKindSchema.partial()

export type UpdateTicketKindInput = z.infer<typeof updateTicketKindSchema>

export const ticketKindIdParamsSchema = z.object({
  id: z.uuid(),
})

export type TicketKindIdParams = z.infer<typeof ticketKindIdParamsSchema>
