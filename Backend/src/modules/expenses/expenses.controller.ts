import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import {
  createExpense,
  deleteExpense,
  listExpenses,
} from "./expenses.service.js";

export const getExpenses = asyncHandler(async (req: Request, res: Response) => {
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const { page, limit } = parsePagination(req.query);
  const result = await listExpenses(req.tenantId!, { category, page, limit });
  return sendSuccess(res, result);
});

export const postExpense = asyncHandler(async (req: Request, res: Response) => {
  const expense = await createExpense(req.tenantId!, req.body);
  return sendSuccess(res, expense, "Expense recorded", 201);
});

export const removeExpense = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deleteExpense(req.tenantId!, String(req.params.id));
    return sendSuccess(res, result, "Expense deleted");
  }
);
