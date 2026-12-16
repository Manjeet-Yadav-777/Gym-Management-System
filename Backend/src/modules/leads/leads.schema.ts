import { z } from "zod";

export const LEAD_SOURCES = [
  "WALK_IN",
  "INSTAGRAM",
  "FACEBOOK",
  "WHATSAPP",
  "REFERRAL",
  "WEBSITE",
  "OTHER",
] as const;

export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "TRIAL",
  "CONVERTED",
  "LOST",
] as const;

export const createLeadSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, "Full name is required"),
    phone: z
      .string()
      .regex(/^\d{10,15}$/, "Valid 10-15 digit phone number is required"),
    email: z.string().email("Invalid email").optional().or(z.literal("")),
    source: z.enum(LEAD_SOURCES).default("WALK_IN"),
    status: z.enum(LEAD_STATUSES).default("NEW"),
    interestedPlan: z.string().optional(),
    followUpDate: z.string().optional().or(z.literal("")),
    notes: z.string().optional(),
  }),
});

export const updateLeadSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    fullName: z.string().min(2).optional(),
    phone: z
      .string()
      .regex(/^\d{10,15}$/)
      .optional(),
    email: z.string().email().optional().or(z.literal("")),
    source: z.enum(LEAD_SOURCES).optional(),
    status: z.enum(LEAD_STATUSES).optional(),
    interestedPlan: z.string().optional().or(z.literal("")),
    followUpDate: z.string().nullable().optional(),
    notes: z.string().optional().or(z.literal("")),
  }),
});

export const convertLeadSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    planId: z.string().min(1, "Membership plan is required"),
    totalFeeInr: z.coerce.number().int().nonnegative().optional(),
    notes: z.string().optional(),
  }),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>["body"];
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>["body"];
export type ConvertLeadInput = z.infer<typeof convertLeadSchema>["body"];
