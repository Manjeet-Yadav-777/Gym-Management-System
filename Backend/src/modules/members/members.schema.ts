import { z } from "zod"

export const createMemberSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, "Full name is required"),
    phone: z.string().min(10, "Valid phone number is required"),
    email: z.string().email().optional().or(z.literal("")),
    planId: z.string().optional(),
    totalFeeInr: z.coerce.number().int().nonnegative().optional(),
    notes: z.string().optional(),
  }),
})

export const updateMemberSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    fullName: z.string().min(2).optional(),
    phone: z.string().min(10).optional(),
    email: z.string().email().optional().or(z.literal("")),
    planId: z.string().optional(),
    status: z.enum(["ACTIVE", "EXPIRED", "FROZEN"]).optional(),
    notes: z.string().optional(),
  }),
})

export type CreateMemberInput = z.infer<typeof createMemberSchema>["body"]
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>["body"]
