import { z } from "zod";

export const createExpenseSchema = z.object({
  body: z.object({
    title: z.string().min(2, "Title is required"),
    category: z
      .enum(["SALARY", "RENT", "UTILITIES", "MAINTENANCE", "OTHER"])
      .default("OTHER"),
    amountInr: z.coerce.number().int().positive("Amount must be > 0"),
    mode: z.enum(["CASH", "UPI", "CARD"]).default("UPI"),
    staffUserId: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>["body"];
