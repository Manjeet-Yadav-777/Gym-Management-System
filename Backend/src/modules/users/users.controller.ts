import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import {
  createStaffUser,
  listStaffUsers,
  updateStaffUser,
} from "./users.service.js";

export const getUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req.query);
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const activeOnly = req.query.activeOnly === "true";
  const result = await listStaffUsers(req.tenantId!, {
    page,
    limit,
    search,
    activeOnly,
  });
  return sendSuccess(res, result);
});

export const postUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await createStaffUser(req.tenantId!, req.body);
  return sendSuccess(res, user, "Staff account created", 201);
});

export const patchUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateStaffUser(
    req.tenantId!,
    String(req.params.id),
    req.user!.userId,
    req.body
  );
  return sendSuccess(res, user, "Staff account updated");
});
