import { z } from "zod"

export const signupSchema = z.object({
  body: z.object({
    gymName: z.string().min(2, "Gym name must be at least 2 characters"),
    city: z.string().optional(),
    phone: z.string().optional(),
    ownerName: z.string().min(2, "Owner name is required"),
    email: z.string().email("Valid email is required"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  }),
})

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("Valid email is required"),
    password: z.string().min(1, "Password is required"),
  }),
})

export const updateTenantSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Gym name must be at least 2 characters"),
    city: z.string().optional(),
    phone: z.string().optional(),
  }),
})

export type SignupInput = z.infer<typeof signupSchema>["body"]
export type LoginInput = z.infer<typeof loginSchema>["body"]
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>["body"]
