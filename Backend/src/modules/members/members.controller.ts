import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import {
  bulkUploadMembers,
  createMember,
  deleteMember,
  getMemberById,
  listMembers,
  updateMember,
} from "./members.service.js";

export const getMembers = asyncHandler(async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const status =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const hasDue = req.query.hasDue === "true";
  const { page, limit } = parsePagination(req.query);
  const result = await listMembers(req.tenantId!, {
    search,
    status,
    hasDue,
    page,
    limit,
  });
  return sendSuccess(res, result);
});

export const getMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await getMemberById(req.tenantId!, String(req.params.id));
  return sendSuccess(res, member);
});

export const postMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await createMember(req.tenantId!, req.body);
  return sendSuccess(res, member, "Member added", 201);
});

export const patchMember = asyncHandler(async (req: Request, res: Response) => {
  const member = await updateMember(
    req.tenantId!,
    String(req.params.id),
    req.body
  );
  return sendSuccess(res, member, "Member updated");
});

export const removeMember = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deleteMember(req.tenantId!, String(req.params.id));
    return sendSuccess(res, result, "Member deleted");
  }
);

export const postBulkUploadMembers = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await bulkUploadMembers(req.tenantId!, req.body.csvText);
    return sendSuccess(
      res,
      result,
      `${result.importedCount} member${result.importedCount === 1 ? "" : "s"} imported successfully`,
      201
    );
  }
);
