import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireFeature } from "../../middlewares/feature.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import { getUsers, patchUser, postUser } from "./users.controller.js";
import { createUserSchema, updateUserSchema } from "./users.schema.js";

const router = Router();

router.use(
  authMiddleware,
  requireRole("OWNER"),
  requireFeature("staffAndSalaries")
);

router.get("/", getUsers);
router.post("/", validate(createUserSchema), postUser);
router.patch("/:id", validate(updateUserSchema), patchUser);

export default router;
