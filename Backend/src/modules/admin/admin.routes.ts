import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getHealth,
  getOverview,
  getPlatformExpenses,
  getSaasPayments,
  getSaasPlans,
  getTenantDetails,
  getTenantsAdmin,
  patchTenantAdmin,
  postImpersonate,
  postPlatformExpense,
  postSaasPayment,
  postSaasPlan,
  postTenantAdmin,
  removePlatformExpense,
  removeSaasPlan,
  removeTenantAdmin,
} from "./admin.controller.js";
import { createExpenseSchema } from "../expenses/expenses.schema.js";
import {
  createSaasPlanSchema,
  createTenantAdminSchema,
  recordSaasPaymentSchema,
  updateTenantAdminSchema,
} from "./admin.schema.js";

const router = Router();

router.use(authMiddleware, requireRole("SUPER_ADMIN"));

router.get("/overview", getOverview);
router.get("/health", getHealth);
router.get("/plans", getSaasPlans);
router.post("/plans", validate(createSaasPlanSchema), postSaasPlan);
router.delete("/plans/:id", removeSaasPlan);

router.get("/payments", getSaasPayments);
router.post("/payments", validate(recordSaasPaymentSchema), postSaasPayment);
router.get("/expenses", getPlatformExpenses);
router.post("/expenses", validate(createExpenseSchema), postPlatformExpense);
router.delete("/expenses/:id", removePlatformExpense);

router.get("/tenants", getTenantsAdmin);
router.post("/tenants", validate(createTenantAdminSchema), postTenantAdmin);
router.get("/tenants/:id", getTenantDetails);
router.post("/tenants/:id/impersonate", postImpersonate);
router.patch(
  "/tenants/:id",
  validate(updateTenantAdminSchema),
  patchTenantAdmin
);
router.delete("/tenants/:id", removeTenantAdmin);

export default router;
