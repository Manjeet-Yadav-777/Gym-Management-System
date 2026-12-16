import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import {
  getDashboardStats,
  getProfitLossReport,
  listPayments,
  recordPayment,
  renewMembership,
} from "./payments.service.js";

export const getStats = asyncHandler(async (req: Request, res: Response) => {
  const stats = await getDashboardStats(req.tenantId!);
  return sendSuccess(res, stats);
});

export const getReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await getProfitLossReport(req.tenantId!);
  return sendSuccess(res, report);
});

export const getPayments = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req.query);
  const result = await listPayments(req.tenantId!, page, limit);
  return sendSuccess(res, result);
});

export const postRenew = asyncHandler(async (req: Request, res: Response) => {
  const result = await renewMembership(req.tenantId!, req.body);
  return sendSuccess(res, result, "Membership renewed", 201);
});

export const postPayment = asyncHandler(async (req: Request, res: Response) => {
  const payment = await recordPayment(req.tenantId!, req.body);
  return sendSuccess(res, payment, "Payment recorded", 201);
});
