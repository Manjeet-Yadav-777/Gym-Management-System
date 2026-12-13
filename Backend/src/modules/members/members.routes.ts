import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getMember,
  getMembers,
  patchMember,
  postBulkUploadMembers,
  postMember,
  removeMember,
} from "./members.controller.js";
import {
  bulkUploadMembersSchema,
  createMemberSchema,
  updateMemberSchema,
} from "./members.schema.js";

const router = Router();

router.use(authMiddleware);

router.get("/", getMembers);
router.get("/:id", getMember);
router.post(
  "/bulk-upload",
  requireRole("OWNER", "MANAGER"),
  validate(bulkUploadMembersSchema),
  postBulkUploadMembers,
);
router.post(
  "/",
  requireRole("OWNER", "MANAGER"),
  validate(createMemberSchema),
  postMember,
);
router.patch(
  "/:id",
  requireRole("OWNER", "MANAGER"),
  validate(updateMemberSchema),
  patchMember,
);
router.delete("/:id", requireRole("OWNER"), removeMember);

export default router;
