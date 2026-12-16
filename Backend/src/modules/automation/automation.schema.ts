import { z } from "zod";

export const RULE_TYPES = [
  "WELCOME",
  "PAYMENT_RECEIPT",
  "EXPIRY_REMINDER",
  "FEE_REMINDER",
  "LEAD_FOLLOWUP",
  "MEMBER_CARD",
] as const;

export type RuleType = (typeof RULE_TYPES)[number];

export const updateConfigSchema = z.object({
  body: z.object({
    isEnabled: z.boolean().optional(),
    phoneNumberId: z.string().trim().optional(),
    wabaId: z.string().trim().optional(),
    accessToken: z.string().trim().optional(),
    rules: z
      .object({
        welcome: z.boolean().optional(),
        paymentReceipt: z.boolean().optional(),
        memberCard: z.boolean().optional(),
        expiryReminder: z.boolean().optional(),
        expiryDaysBefore: z.coerce.number().int().min(1).max(30).optional(),
        feeReminder: z.boolean().optional(),
        feeReminderCooldownDays: z.coerce
          .number()
          .int()
          .min(1)
          .max(30)
          .optional(),
        leadFollowup: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const SUPPORTED_LANGUAGE_CODES = [
  "en",
  "en_US",
  "en_GB",
  "hi",
  "mr",
  "gu",
  "pa",
  "bn",
  "ta",
  "te",
  "kn",
  "ml",
  "ur",
] as const;

export const ALLOWED_TEMPLATE_VARS = new Set([
  "member_name",
  "gym_name",
  "plan_name",
  "amount_paid",
  "amount_due",
  "expiry_date",
  "invoice_no",
  "member_id",
  "status",
]);

export const upsertTemplateSchema = z.object({
  params: z.object({
    ruleType: z.enum(RULE_TYPES),
  }),
  body: z
    .object({
      metaTemplateName: z
        .string()
        .trim()
        .min(2, "Meta template name is required")
        .regex(
          /^[a-z0-9_]+$/,
          "Meta template name can only use lowercase letters, numbers, and underscores (e.g. gym_fee_due)"
        ),
      languageCode: z
        .enum(SUPPORTED_LANGUAGE_CODES, {
          message: "Unsupported WhatsApp template language code",
        })
        .default("en"),
      bodyText: z
        .string()
        .trim()
        .min(5, "Template message must be at least 5 characters")
        .max(1000, "Template message cannot exceed 1000 characters"),
      isActive: z.boolean().optional(),
    })
    .superRefine((data, ctx) => {
      const matches = data.bodyText.matchAll(/\{\{(\w+)\}\}/g);
      for (const m of matches) {
        if (!ALLOWED_TEMPLATE_VARS.has(m[1])) {
          ctx.addIssue({
            code: "custom",
            path: ["bodyText"],
            message: `Unknown variable "{{${m[1]}}}". Allowed: ${Array.from(
              ALLOWED_TEMPLATE_VARS
            )
              .map((v) => `{{${v}}}`)
              .join(", ")}`,
          });
          break;
        }
      }

      if (
        data.languageCode.startsWith("en") &&
        /[\u0900-\u0D7F\u0600-\u06FF]/.test(data.bodyText)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["languageCode"],
          message:
            "Message contains non-English script while an English language code is selected",
        });
      }
    }),
});

export const sendTestMessageSchema = z.object({
  body: z.object({
    phone: z.string().trim().min(10, "Valid phone number is required"),
    ruleType: z.enum(RULE_TYPES).optional(),
  }),
});

export type UpdateConfigInput = z.infer<typeof updateConfigSchema>["body"];
export type UpsertTemplateInput = z.infer<typeof upsertTemplateSchema>["body"];
export type SendTestMessageInput = z.infer<
  typeof sendTestMessageSchema
>["body"];
