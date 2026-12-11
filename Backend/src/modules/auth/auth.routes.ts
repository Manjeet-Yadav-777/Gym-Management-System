import { Router } from "express"
import { authMiddleware } from "../../middlewares/auth.middleware.js"
import { requireRole } from "../../middlewares/role.middleware.js"
import { validate } from "../../middlewares/validate.middleware.js"
import { login, me, patchTenant } from "./auth.controller.js"
import { loginSchema, updateTenantSchema } from "./auth.schema.js"

const router = Router()

router.post("/signup", (_req, res) => {
  res.status(403).json({
    success: false,
    message: "Public signup is disabled. Please contact your administrator.",
  })
})
router.post("/login", validate(loginSchema), login)
router.get("/me", authMiddleware, me)
router.patch(
  "/tenant",
  authMiddleware,
  requireRole("OWNER"),
  validate(updateTenantSchema),
  patchTenant
)

export default router
