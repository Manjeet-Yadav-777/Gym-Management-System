import { z } from "zod";

export const createSaasPlanSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Plan name is required"),
    billingType: z.enum(["FIXED", "PER_MEMBER"]).default("FIXED"),
    priceInr: z.coerce.number().int().nonnegative("Price must be >= 0"),
    durationDays: z.coerce.number().int().positive().default(30),
    maxMembers: z.coerce.number().int().positive().optional(),
    description: z.string().optional(),
  }),
});

export const createTenantAdminSchema = z.object({
  body: z.object({
    gymName: z.string().min(2, "Gym name must be at least 2 characters"),
    city: z.string().optional(),
    phone: z.string().optional(),
    saasPlanId: z.string().optional(),
    ownerName: z.string().min(2, "Owner name is required"),
    email: z.string().email("Valid email is required"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  }),
});

export const updateTenantAdminSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    saasPlanId: z.string().nullable().optional(),
    isActive: z.boolean().optional(),
    features: z
      .object({
        staffAndSalaries: z.boolean().optional(),
        expensesAndReports: z.boolean().optional(),
        idCards: z.boolean().optional(),
        whatsappReminders: z.boolean().optional(),
        leadsCrm: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const recordSaasPaymentSchema = z.object({
  body: z.object({
    tenantId: z.string().min(1, "Gym workspace is required"),
    amountInr: z.coerce.number().int().positive("Amount must be > 0"),
    paymentMode: z.enum(["CASH", "UPI", "CARD"]).default("UPI"),
    notes: z.string().optional(),
  }),
});

export type CreateSaasPlanInput = z.infer<typeof createSaasPlanSchema>["body"];
export type CreateTenantAdminInput = z.infer<
  typeof createTenantAdminSchema
>["body"];
export type UpdateTenantAdminInput = z.infer<
  typeof updateTenantAdminSchema
>["body"];
export type RecordSaasPaymentInput = z.infer<
  typeof recordSaasPaymentSchema
>["body"];
