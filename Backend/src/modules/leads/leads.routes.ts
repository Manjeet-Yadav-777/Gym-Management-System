import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireFeature } from "../../middlewares/feature.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getLeads,
  patchLead,
  postConvertLead,
  postLead,
  removeLead,
} from "./leads.controller.js";
import {
  convertLeadSchema,
  createLeadSchema,
  updateLeadSchema,
} from "./leads.schema.js";

const router = Router();

router.use(authMiddleware, requireFeature("leadsCrm"));

router.get("/", getLeads);
router.post(
  "/",
  requireRole("OWNER", "MANAGER"),
  validate(createLeadSchema),
  postLead
);
router.patch(
  "/:id",
  requireRole("OWNER", "MANAGER"),
  validate(updateLeadSchema),
  patchLead
);
router.post(
  "/:id/convert",
  requireRole("OWNER", "MANAGER"),
  validate(convertLeadSchema),
  postConvertLead
);
router.delete("/:id", requireRole("OWNER", "MANAGER"), removeLead);

export default router;
