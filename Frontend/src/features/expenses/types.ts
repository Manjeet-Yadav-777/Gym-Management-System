import type { PaymentMode } from "@/features/members/types";

export type ExpenseCategory =
  "SALARY" | "RENT" | "UTILITIES" | "MAINTENANCE" | "OTHER";

export interface Expense {
  id: string;
  tenantId: string;
  title: string;
  category: ExpenseCategory;
  amountInr: number;
  mode: PaymentMode;
  staffUserId: string | null;
  notes: string | null;
  paidAt: string;
}

export interface CreateExpenseInput {
  title: string;
  category: ExpenseCategory;
  amountInr: number;
  mode: PaymentMode;
  staffUserId?: string;
  notes?: string;
}
