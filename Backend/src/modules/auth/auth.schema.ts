import { z } from "zod";

export const signupSchema = z.object({
  body: z.object({
    gymName: z.string().min(2, "Gym name must be at least 2 characters"),
    city: z.string().optional(),
    phone: z.string().optional(),
    ownerName: z.string().min(2, "Owner name is required"),
    email: z.string().email("Valid email is required"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Valid email is required"),
    password: z.string().min(1, "Password is required"),
  }),
});

export const updateTenantSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Gym name must be at least 2 characters"),
    city: z.string().optional(),
    phone: z.string().optional(),
    invoiceBranding: z
      .object({
        heading: z.string().max(60).optional(),
        accentColor: z
          .enum(["emerald", "amber", "blue", "slate", "rose"])
          .optional(),
        logoDataUrl: z
          .string()
          .max(350_000, "Logo image must be under 250KB")
          .optional(),
        address: z.string().max(250).optional(),
        gstin: z.string().max(30).optional(),
        terms: z.string().max(300).optional(),
        signatory: z.string().max(80).optional(),
        showPaidStamp: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters"),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email("Valid email is required"),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters"),
  }),
});

export type SignupInput = z.infer<typeof signupSchema>["body"];
export type LoginInput = z.infer<typeof loginSchema>["body"];
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>["body"];
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>["body"];
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>["body"];
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>["body"];
