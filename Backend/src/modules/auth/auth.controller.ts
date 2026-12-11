import type { Request, Response } from "express"
import { sendSuccess } from "../../utils/apiResponse.js"
import { asyncHandler } from "../../utils/asyncHandler.js"
import {
  getCurrentUser,
  loginUser,
  signupTenant,
} from "./auth.service.js"

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const result = await signupTenant(req.body)
  return sendSuccess(res, result, "Gym workspace created", 201)
})

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body)
  return sendSuccess(res, result, "Login successful")
})

export const me = asyncHandler(async (req: Request, res: Response) => {
  const result = await getCurrentUser(req.user!.userId, req.tenantId!)
  return sendSuccess(res, result)
})
