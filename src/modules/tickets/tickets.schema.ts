import { z } from 'zod'

/**
 * The last step. The tickets have been chosen and every one of them has a
 * name and a birthdate, and now they are bought.
 */
export const checkoutTicketsSchema = z.object({
  items: z
    .array(
      z.object({
        kindId: z.uuid(),
        guestName: z
          .string()
          .min(1, 'Every ticket needs a name')
          .max(120)
          .trim(),
        guestBirthdate: z.coerce
          .date()
          .refine(
            (date) => date.getTime() < Date.now(),
            'That day has not happened yet',
          ),
      }),
    )
    .min(1, 'A basket with nothing in it is not an order')
    .max(20),
})

export type CheckoutTicketsInput = z.infer<typeof checkoutTicketsSchema>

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

/** What the staff may tick off at the gate. */
export const updateTicketFlagsSchema = z
  .object({
    isPaid: z.boolean().optional(),
    isUsed: z.boolean().optional(),
  })
  .refine((flags) => flags.isPaid !== undefined || flags.isUsed !== undefined, {
    message: 'Nothing to change',
  })

export type UpdateTicketFlagsInput = z.infer<typeof updateTicketFlagsSchema>

export const ticketIdParamsSchema = z.object({
  id: z.uuid(),
})

export type TicketIdParams = z.infer<typeof ticketIdParamsSchema>

export const ticketLookupSchema = z.object({
  code: z.string().min(4).max(64).trim(),
})

export type TicketLookupInput = z.infer<typeof ticketLookupSchema>
