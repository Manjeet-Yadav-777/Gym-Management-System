import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireFeature } from "../../middlewares/feature.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getAutomationOverview,
  getLogs,
  postRunReminders,
  postTestMessage,
  putConfig,
  putTemplate,
} from "./automation.controller.js";
import {
  sendTestMessageSchema,
  updateConfigSchema,
  upsertTemplateSchema,
} from "./automation.schema.js";

const router = Router();

router.use(
  authMiddleware,
  requireRole("OWNER"),
  requireFeature("whatsappReminders")
);

router.get("/", getAutomationOverview);
router.put("/config", validate(updateConfigSchema), putConfig);
router.put("/templates/:ruleType", validate(upsertTemplateSchema), putTemplate);
router.post("/test", validate(sendTestMessageSchema), postTestMessage);
router.post("/run-reminders", postRunReminders);
router.get("/logs", getLogs);

export default router;
