import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware.js";
import { requireRole } from "../../middlewares/role.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  getExpenses,
  postExpense,
  removeExpense,
} from "./expenses.controller.js";
import { createExpenseSchema } from "./expenses.schema.js";

const router = Router();

router.use(authMiddleware, requireRole("OWNER"));

router.get("/", getExpenses);
router.post("/", validate(createExpenseSchema), postExpense);
router.delete("/:id", removeExpense);

export default router;
