import { z } from "zod";

export const renewMemberSchema = z.object({
  body: z.object({
    memberId: z.string().min(1, "Member is required"),
    planId: z.string().min(1, "Plan is required"),
    paymentMode: z.enum(["CASH", "UPI", "CARD"]).default("UPI"),
    amountPaid: z.coerce.number().int().nonnegative().optional(),
    notes: z.string().optional(),
  }),
});

export const recordPaymentSchema = z.object({
  body: z.object({
    memberId: z.string().min(1, "Member is required"),
    amountInr: z.coerce.number().int().positive("Amount must be > 0"),
    paymentMode: z.enum(["CASH", "UPI", "CARD"]).default("UPI"),
    notes: z.string().optional(),
  }),
});

export type RenewMemberInput = z.infer<typeof renewMemberSchema>["body"];
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>["body"];
