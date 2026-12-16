import { z } from "zod";

export const createPlanSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Plan name is required"),
    durationDays: z.coerce.number().int().positive("Duration must be > 0 days"),
    priceInr: z.coerce.number().int().nonnegative("Price must be >= 0"),
    description: z.string().optional(),
  }),
});

export const updatePlanSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().min(2).optional(),
    durationDays: z.coerce.number().int().positive().optional(),
    priceInr: z.coerce.number().int().nonnegative().optional(),
    description: z.string().optional(),
    isActive: z.boolean().optional(),
  }),
});

export type CreatePlanInput = z.infer<typeof createPlanSchema>["body"];
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>["body"];
