import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getSubscription,
  login,
  me,
  patchTenant,
  postChangePassword,
  postForgotPassword,
  postResetPassword,
} from "./auth.controller.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  updateTenantSchema,
} from "./auth.schema.js";

const router = Router();

router.post("/signup", (_req, res) => {
  res.status(403).json({
    success: false,
    message: "Public signup is disabled. Please contact your administrator.",
  });
});
router.post("/login", validate(loginSchema), login);
router.post(
  "/forgot-password",
  validate(forgotPasswordSchema),
  postForgotPassword
);
router.post(
  "/reset-password",
  validate(resetPasswordSchema),
  postResetPassword
);
router.post(
  "/change-password",
  authMiddleware,
  validate(changePasswordSchema),
  postChangePassword
);
router.get("/me", authMiddleware, me);
router.get(
  "/subscription",
  authMiddleware,
  requireRole("OWNER"),
  getSubscription
);
router.patch(
  "/tenant",
  authMiddleware,
  requireRole("OWNER"),
  validate(updateTenantSchema),
  patchTenant
);

export default router;
