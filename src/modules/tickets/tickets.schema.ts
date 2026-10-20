import { z } from 'zod'

/** Step one: buy the tickets. */
export const purchaseTicketsSchema = z.object({
  kindId: z.uuid(),
  quantity: z.coerce.number().int().min(1).max(20),
})

export type PurchaseTicketsInput = z.infer<typeof purchaseTicketsSchema>

/** Step two: say who the ticket is for. */
export const setGuestSchema = z.object({
  guestName: z.string().min(1, 'Who is this ticket for?').max(120).trim(),
  guestBirthdate: z.coerce
    .date()
    .refine(
      (date) => date.getTime() < Date.now(),
      'That day has not happened yet',
    ),
})

export type SetGuestInput = z.infer<typeof setGuestSchema>

export const ticketIdParamsSchema = z.object({
  id: z.uuid(),
})

export type TicketIdParams = z.infer<typeof ticketIdParamsSchema>

export const ticketLookupSchema = z.object({
  code: z.string().min(4).max(64).trim(),
})

export type TicketLookupInput = z.infer<typeof ticketLookupSchema>
