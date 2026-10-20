import { z } from 'zod'

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        merchId: z.uuid(),
        quantity: z.coerce.number().int().min(1).max(20),
        selectedSize: z.string().max(40).optional(),
        selectedColor: z.string().max(40).optional(),
      }),
    )
    .min(1, 'A basket with nothing in it is not an order')
    .max(50),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>

export const orderIdParamsSchema = z.object({
  id: z.uuid(),
})

export type OrderIdParams = z.infer<typeof orderIdParamsSchema>

export const orderItemIdParamsSchema = z.object({
  id: z.uuid(),
})

export type OrderItemIdParams = z.infer<typeof orderItemIdParamsSchema>

export const updatePickupSchema = z.object({
  pickupStatus: z.enum(['PENDING', 'COLLECTED', 'CANCELLED']),
})

export type UpdatePickupInput = z.infer<typeof updatePickupSchema>
