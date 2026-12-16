import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import { PAYMENTS_STATS_KEY } from "@/features/payments/hooks/usePayments";
import type { PaginatedResponse } from "@/lib/apiClient";
import { createExpenseApi, deleteExpenseApi } from "../api/expensesApi";
import type { CreateExpenseInput, Expense } from "../types";

export const EXPENSES_KEY = "/expenses";

function buildExpensesKey(filters?: {
  category?: string;
  page?: number;
  limit?: number;
}) {
  const params = new URLSearchParams();
  if (filters?.category) params.set("category", filters.category);
  if (filters?.page) params.set("page", String(filters.page));
  if (filters?.limit) params.set("limit", String(filters.limit));
  const qs = params.toString();
  return qs ? `${EXPENSES_KEY}?${qs}` : EXPENSES_KEY;
}

export function useExpenses(filters?: {
  category?: string;
  page?: number;
  limit?: number;
}) {
  return useSWR<PaginatedResponse<Expense>>(buildExpensesKey(filters));
}

export function useCreateExpense() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    EXPENSES_KEY,
    async (_key, { arg }: { arg: CreateExpenseInput }) => createExpenseApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(EXPENSES_KEY)
        );
        mutate(PAYMENTS_STATS_KEY);
      },
    }
  );
}

export function useDeleteExpense() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${EXPENSES_KEY}/delete`,
    async (_key, { arg }: { arg: string }) => deleteExpenseApi(arg),
    {
      onSuccess: () => {
        mutate(
          (key) => typeof key === "string" && key.startsWith(EXPENSES_KEY)
        );
        mutate(PAYMENTS_STATS_KEY);
      },
    }
  );
}
