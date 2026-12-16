import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getPlans,
  patchPlan,
  postPlan,
  removePlan,
} from "./plans.controller.js";
import { createPlanSchema, updatePlanSchema } from "./plans.schema.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getPlans);
router.post(
  "/",
  requireRole("OWNER", "MANAGER"),
  validate(createPlanSchema),
  postPlan
);
router.patch(
  "/:id",
  requireRole("OWNER", "MANAGER"),
  validate(updatePlanSchema),
  patchPlan
);
router.delete("/:id", requireRole("OWNER"), removePlan);

export default router;
