import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import {
  convertLeadToMember,
  createLead,
  deleteLead,
  listLeads,
  updateLead,
} from "./leads.service.js";

export const getLeads = asyncHandler(async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const status =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const source =
    typeof req.query.source === "string" ? req.query.source : undefined;
  const { page, limit } = parsePagination(req.query);
  const result = await listLeads(req.tenantId!, {
    search,
    status,
    source,
    page,
    limit,
  });
  return sendSuccess(res, result);
});

export const postLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await createLead(req.tenantId!, req.body);
  return sendSuccess(res, lead, "Lead added", 201);
});

export const patchLead = asyncHandler(async (req: Request, res: Response) => {
  const lead = await updateLead(req.tenantId!, String(req.params.id), req.body);
  return sendSuccess(res, lead, "Lead updated");
});

export const removeLead = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteLead(req.tenantId!, String(req.params.id));
  return sendSuccess(res, result, "Lead deleted");
});

export const postConvertLead = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await convertLeadToMember(
      req.tenantId!,
      String(req.params.id),
      req.body
    );
    return sendSuccess(res, result, "Lead converted to member", 201);
  }
);
