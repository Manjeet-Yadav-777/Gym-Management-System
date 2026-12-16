import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireFeature } from "../../middlewares/feature.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getPayments,
  getReport,
  getStats,
  postPayment,
  postRenew,
} from "./payments.controller.js";
import { recordPaymentSchema, renewMemberSchema } from "./payments.schema.js";

const router = Router();

router.use(authMiddleware);

router.get("/stats", getStats);
router.get(
  "/report",
  requireRole("OWNER"),
  requireFeature("expensesAndReports"),
  getReport
);
router.get("/", getPayments);
router.post(
  "/",
  requireRole("OWNER", "MANAGER"),
  validate(recordPaymentSchema),
  postPayment
);
router.post(
  "/renew",
  requireRole("OWNER", "MANAGER"),
  validate(renewMemberSchema),
  postRenew
);

export default router;
