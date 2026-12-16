import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import { paginate } from "../../utils/pagination.js";
import type { CreateExpenseInput } from "./expenses.schema.js";

function getPayableSalaryForMonth(
  monthlySalary: number,
  joinedAt: Date,
  refDate = new Date()
): number {
  if (monthlySalary <= 0) return 0;
  const sameMonth =
    joinedAt.getFullYear() === refDate.getFullYear() &&
    joinedAt.getMonth() === refDate.getMonth();

  if (!sameMonth || joinedAt.getDate() === 1) {
    return monthlySalary;
  }

  const daysInMonth = new Date(
    refDate.getFullYear(),
    refDate.getMonth() + 1,
    0
  ).getDate();
  const activeDays = daysInMonth - joinedAt.getDate() + 1;
  return Math.round((monthlySalary * activeDays) / daysInMonth);
}

export async function listExpenses(
  tenantId: string,
  filters?: { category?: string; page?: number; limit?: number }
) {
  const expenses = await db.orm.public.Expense.where({ tenantId }).all();

  const filtered = expenses
    .filter((e) => !filters?.category || e.category === filters.category)
    .sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
    );

  return paginate(filtered, filters?.page ?? 1, filters?.limit ?? 10);
}

export async function createExpense(
  tenantId: string,
  input: CreateExpenseInput
) {
  if (input.category === "SALARY" && input.staffUserId) {
    const staff = await db.orm.public.User.where({
      id: input.staffUserId,
      tenantId,
    }).first();

    if (!staff) {
      throw new AppError("Staff member not found", 404);
    }

    if (staff.salaryInr > 0) {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const existing = await db.orm.public.Expense.where({
        tenantId,
        category: "SALARY",
      }).all();

      const paidThisMonth = existing
        .filter(
          (e) => e.staffUserId === staff.id && new Date(e.paidAt) >= monthStart
        )
        .reduce((sum, e) => sum + e.amountInr, 0);

      const payableSalary = getPayableSalaryForMonth(
        staff.salaryInr,
        new Date(staff.createdAt),
        now
      );
      const remaining = Math.max(0, payableSalary - paidThisMonth);
      if (remaining <= 0) {
        throw new AppError(
          `${staff.name}'s salary for this month is already fully paid`,
          400
        );
      }
      if (input.amountInr > remaining) {
        throw new AppError(
          `Amount cannot exceed remaining salary of ₹${remaining.toLocaleString("en-IN")}`,
          400
        );
      }
    }
  }

  return db.orm.public.Expense.create({
    tenantId,
    title: input.title.trim(),
    category: input.category,
    amountInr: input.amountInr,
    mode: input.mode,
    staffUserId: input.staffUserId || null,
    notes: input.notes?.trim() || null,
  });
}

export async function deleteExpense(tenantId: string, expenseId: string) {
  const existing = await db.orm.public.Expense.where({
    id: expenseId,
    tenantId,
  }).first();

  if (!existing) {
    throw new AppError("Expense not found", 404);
  }

  await db.orm.public.Expense.where({ id: expenseId, tenantId }).delete();
  return { deleted: true };
}
