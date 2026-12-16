import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import {
  type AdminPeriod,
  createPlatformExpense,
  createSaasPlan,
  createTenantByAdmin,
  deletePlatformExpense,
  deleteSaasPlan,
  deleteTenantByAdmin,
  getAdminOverview,
  getSystemHealth,
  getTenantDetailsByAdmin,
  impersonateTenantOwner,
  listPlatformExpenses,
  listSaasPayments,
  listSaasPlans,
  listTenantsByAdmin,
  recordSaasPayment,
  updateTenantByAdmin,
} from "./admin.service.js";

export const getOverview = asyncHandler(async (req: Request, res: Response) => {
  const raw = String(req.query.period ?? "overall");
  const period: AdminPeriod =
    raw === "daily" || raw === "monthly" ? raw : "overall";
  const data = await getAdminOverview(period);
  return sendSuccess(res, data);
});

export const getHealth = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getSystemHealth();
  return sendSuccess(res, data);
});

export const getSaasPlans = asyncHandler(
  async (_req: Request, res: Response) => {
    const plans = await listSaasPlans();
    return sendSuccess(res, plans);
  }
);

export const postSaasPlan = asyncHandler(
  async (req: Request, res: Response) => {
    const plan = await createSaasPlan(req.body);
    return sendSuccess(res, plan, "SaaS plan created", 201);
  }
);

export const removeSaasPlan = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deleteSaasPlan(String(req.params.id));
    return sendSuccess(res, result, "SaaS plan deleted");
  }
);

export const getSaasPayments = asyncHandler(
  async (req: Request, res: Response) => {
    const { page, limit } = parsePagination(req.query);
    const result = await listSaasPayments(page, limit);
    return sendSuccess(res, result);
  }
);

export const postSaasPayment = asyncHandler(
  async (req: Request, res: Response) => {
    const payment = await recordSaasPayment(req.body);
    return sendSuccess(res, payment, "SaaS payment recorded", 201);
  }
);

export const postTenantAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await createTenantByAdmin(req.body);
    return sendSuccess(res, result, "Gym workspace created", 201);
  }
);

export const getTenantDetails = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await getTenantDetailsByAdmin(String(req.params.id));
    return sendSuccess(res, data);
  }
);

export const postImpersonate = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await impersonateTenantOwner(String(req.params.id));
    return sendSuccess(res, data, "Switched to gym workspace");
  }
);

export const patchTenantAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const updated = await updateTenantByAdmin(String(req.params.id), req.body);
    return sendSuccess(res, updated, "Gym tenant updated");
  }
);

export const removeTenantAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deleteTenantByAdmin(String(req.params.id));
    return sendSuccess(res, result, "Gym tenant deleted");
  }
);

export const postPlatformExpense = asyncHandler(
  async (req: Request, res: Response) => {
    const expense = await createPlatformExpense(req.body);
    return sendSuccess(res, expense, "Platform expense recorded", 201);
  }
);

export const removePlatformExpense = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deletePlatformExpense(String(req.params.id));
    return sendSuccess(res, result, "Platform expense deleted");
  }
);

export const getTenantsAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const { page, limit } = parsePagination(req.query);
    const search =
      typeof req.query.search === "string" ? req.query.search : undefined;
    const pendingOnly = req.query.pendingOnly === "true";
    const result = await listTenantsByAdmin({
      page,
      limit,
      search,
      pendingOnly,
    });
    return sendSuccess(res, result);
  }
);

export const getPlatformExpenses = asyncHandler(
  async (req: Request, res: Response) => {
    const { page, limit } = parsePagination(req.query);
    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;
    const result = await listPlatformExpenses({ page, limit, category });
    return sendSuccess(res, result);
  }
);
