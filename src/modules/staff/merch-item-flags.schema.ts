import { z } from 'zod'

export const merchItemIdParamsSchema = z.object({
  id: z.uuid(),
})

export type MerchItemIdParams = z.infer<typeof merchItemIdParamsSchema>

/** What may be ticked off on a line of a merch order. */
export const updateMerchItemFlagsSchema = z
  .object({
    isPaid: z.boolean().optional(),
    pickupStatus: z.enum(['PENDING', 'COLLECTED', 'CANCELLED']).optional(),
  })
  .refine(
    (flags) => flags.isPaid !== undefined || flags.pickupStatus !== undefined,
    { message: 'Nothing to change' },
  )

export type UpdateMerchItemFlagsInput = z.infer<
  typeof updateMerchItemFlagsSchema
>
