import type { Request, Response } from "express"
import { sendSuccess } from "../../utils/apiResponse.js"
import { asyncHandler } from "../../utils/asyncHandler.js"
import {
  createStaffUser,
  listStaffUsers,
  updateStaffUser,
} from "./users.service.js"

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const users = await listStaffUsers(req.tenantId!)
  return sendSuccess(res, users)
})

export const postUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await createStaffUser(req.tenantId!, req.body)
  return sendSuccess(res, user, "Staff account created", 201)
})

export const patchUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateStaffUser(
    req.tenantId!,
    String(req.params.id),
    req.user!.userId,
    req.body
  )
  return sendSuccess(res, user, "Staff account updated")
})
