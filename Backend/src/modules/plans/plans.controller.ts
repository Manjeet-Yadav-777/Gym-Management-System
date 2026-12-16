import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createPlan,
  deletePlan,
  listPlans,
  updatePlan,
} from "./plans.service.js";

export const getPlans = asyncHandler(async (req: Request, res: Response) => {
  const plans = await listPlans(req.tenantId!);
  return sendSuccess(res, plans);
});

export const postPlan = asyncHandler(async (req: Request, res: Response) => {
  const plan = await createPlan(req.tenantId!, req.body);
  return sendSuccess(res, plan, "Plan created", 201);
});

export const patchPlan = asyncHandler(async (req: Request, res: Response) => {
  const plan = await updatePlan(req.tenantId!, String(req.params.id), req.body);
  return sendSuccess(res, plan, "Plan updated");
});

export const removePlan = asyncHandler(async (req: Request, res: Response) => {
  const result = await deletePlan(req.tenantId!, String(req.params.id));
  return sendSuccess(res, result, "Plan deleted");
});
