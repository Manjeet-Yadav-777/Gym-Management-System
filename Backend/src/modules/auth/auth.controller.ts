import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  changePassword,
  forgotPassword,
  getCurrentUser,
  getTenantSubscription,
  loginUser,
  resetPassword,
  signupTenant,
  updateTenantProfile,
} from "./auth.service.js";

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const result = await signupTenant(req.body);
  return sendSuccess(res, result, "Gym workspace created", 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body);
  return sendSuccess(res, result, "Login successful");
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const result = await getCurrentUser(req.user!.userId, req.tenantId!);
  return sendSuccess(res, result);
});

export const patchTenant = asyncHandler(async (req: Request, res: Response) => {
  const tenant = await updateTenantProfile(req.tenantId!, req.body);
  return sendSuccess(res, tenant, "Gym settings updated");
});

export const postChangePassword = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await changePassword(req.user!.userId, req.body);
    return sendSuccess(res, result, "Password updated successfully");
  },
);

export const postForgotPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await forgotPassword(req.body);
    return sendSuccess(res, result);
  },
);

export const postResetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await resetPassword(req.body);
    return sendSuccess(res, result, "Password reset successfully");
  },
);

export const getSubscription = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await getTenantSubscription(req.tenantId!);
    return sendSuccess(res, result);
  },
);
